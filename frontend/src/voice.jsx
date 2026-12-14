
import { useRef, useState } from "react";

const VOICE_URL = "ws://localhost:8000/voice";

// Convert microphone audio into PCM16
function toPCM16(samples) {
  const pcm = new Int16Array(samples.length);

  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    pcm[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
  }

  return pcm.buffer;
}

// Wait until WebSocket is connected
function waitForOpen(ws) {
  return new Promise((resolve, reject) => {
    if (ws.readyState === WebSocket.OPEN) {
      resolve();
      return;
    }

    ws.onopen = resolve;
    ws.onerror = () => reject(new Error("WebSocket connection failed"));
    ws.onclose = () => reject(new Error("WebSocket closed before connecting"));
  });
}

function Voice() {
  const [on, setOn] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [caption, setCaption] = useState("");

  const live = useRef({});

  // 1. Microphone -> Backend
  async function startMic(ws) {
    const micCtx = new AudioContext({ sampleRate: 16000 });

    await micCtx.audioWorklet.addModule("/mic-processor.js");

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true
      }
    });

    await micCtx.resume();

    const source = micCtx.createMediaStreamSource(stream);
    const worklet = new AudioWorkletNode(micCtx, "mic-processor");

    source.connect(worklet);

    let saved = [];

    worklet.port.onmessage = (e) => {
      saved.push(...e.data);

      if (saved.length >= 1600 && ws.readyState === WebSocket.OPEN) {
        ws.send(toPCM16(saved.slice(0, 1600)));
        saved = saved.slice(1600);
      }
    };

    return { micCtx, stream, source, worklet };
  }

  // 2. Backend -> Speaker
  function startSpeaker(ws, speakerCtx) {
    let playAt = 0;
    let playing = [];
    let newTurn = true;

    ws.onmessage = async (e) => {
      if (typeof e.data === "string") {
        let msg;

        try {
          msg = JSON.parse(e.data);
        } catch {
          return;
        }

        if (msg.type === "caption") {
          setCaption((old) =>
            newTurn ? msg.text : old + msg.text
          );

          newTurn = false;
        }

        if (msg.type === "done") {
          newTurn = true;
        }

        if (msg.type === "interrupted") {
          playing.forEach((s) => {
            try {
              s.stop();
            } catch {}
          });

          playing = [];
          playAt = speakerCtx.currentTime;
          newTurn = true;
        }

        return;
      }

      const pcm = new Int16Array(e.data);

      const sound = speakerCtx.createBuffer(
        1,
        pcm.length,
        24000
      );

      const channel = sound.getChannelData(0);

      for (let i = 0; i < pcm.length; i++) {
        channel[i] = pcm[i] / 32768;
      }

      const source = speakerCtx.createBufferSource();

      source.buffer = sound;
      source.connect(speakerCtx.destination);

      playAt = Math.max(playAt, speakerCtx.currentTime);

      source.start(playAt);
      playAt += sound.duration;

      playing.push(source);

      source.onended = () => {
        playing = playing.filter((s) => s !== source);
      };
    };
  }

  // 3. Start voice assistant
  async function start() {
    if (connecting || on) return;

    setConnecting(true);
    setCaption("");

    const ws = new WebSocket(VOICE_URL);
    ws.binaryType = "arraybuffer";

    const speakerCtx = new AudioContext({ sampleRate: 24000 });

    live.current = { ws, speakerCtx };

    ws.onclose = () => stop();

    try {
      await waitForOpen(ws);

      await speakerCtx.resume();

      startSpeaker(ws, speakerCtx);

      const mic = await startMic(ws);

      live.current = {
        ws,
        speakerCtx,
        ...mic
      };

      setOn(true);

    } catch (err) {
      alert("Voice connection error: " + err.message);
      stop();
    } finally {
      setConnecting(false);
    }
  }

  // 4. Stop everything
  function stop() {
    const {
      ws,
      micCtx,
      speakerCtx,
      stream,
      source,
      worklet
    } = live.current;

    live.current = {};

    ws?.close();

    source?.disconnect();
    worklet?.disconnect();

    stream?.getTracks().forEach((track) => track.stop());

    if (micCtx && micCtx.state !== "closed") {
      micCtx.close();
    }

    if (speakerCtx && speakerCtx.state !== "closed") {
      speakerCtx.close();
    }

    setOn(false);
    setConnecting(false);
    setCaption("");
  }

  return (
    <div className="voice">

      <button
        className={on ? "talk on" : "talk"}
        onClick={on ? stop : start}
        disabled={connecting}
      >
        {connecting
          ? "Connecting..."
          : on
          ? "⏹ Stop"
          : "🎙 Talk to Study Buddy"}
      </button>

      {on && (
        <div className="caption">
          <span>🟢 Listening</span>
          <p>{caption || "Listening... Say hello!"}</p>
        </div>
      )}

    </div>
  );
}

export default Voice;
