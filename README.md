# 📚 Ask My Notes – AI-Powered PDF Question Answering System

Ask My Notes is an AI-powered application that allows users to upload PDF documents and ask questions based on their content. It uses Retrieval-Augmented Generation (RAG) to retrieve relevant information from uploaded documents and generate context-aware answers.

Instead of manually searching through lengthy PDFs, users can simply upload their notes and interact with them through an AI-powered chat interface.

## ✨ Features

- **PDF Upload:** Upload PDF documents and extract their text.
- **AI-Powered Q&A:** Ask questions based on uploaded documents.
- **RAG Pipeline:** Retrieve relevant document content before generating answers.
- **Vector Database:** Store and search document embeddings using ChromaDB.
- **AI Integration:** Generate responses using the Groq API.
- **AI Agent:** Process user questions through an agent endpoint.
- **Voice Interaction:** Voice-related functionality through the voice module.
- **Interactive UI:** Modern React-based user interface.

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite |
| Backend | Python, FastAPI |
| AI Model API | Groq |
| RAG Framework | Retrieval-Augmented Generation |
| Vector Database | ChromaDB |
| Voice Integration | Google Gemini API |
| API Communication | REST API |
| Version Control | Git & GitHub |

## 📁 Project Structure

```text
ask-my-notes/
│
├── backend/
│   ├── main.py
│   ├── voice.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   ├── main.jsx
│   │   └── voice.jsx
│   ├── package.json
│   └── index.html
│
├── .gitignore
└── README.md
```

*Note: The structure above describes the main project files. Your actual repository may contain additional files and folders.*

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/dayanashiju/ask-my-notes.git
cd ask-my-notes
```

### 2. Backend Setup

Open a terminal in the project root.

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file inside the `backend` folder.

Add your own API credentials:

```env
GROQ_API_KEY=your_groq_api_key
GOOGLE_API_KEY=your_google_api_key
```

Replace the placeholder values with your own API keys.

**Important:** Never upload your `.env` file or expose API keys on GitHub.

### 4. Run the Backend

From the `backend` directory, run:

```bash
uvicorn main:app --reload
```

Backend URL:

`http://127.0.0.1:8000`

FastAPI documentation:

`http://127.0.0.1:8000/docs`

### 5. Frontend Setup

Open a new terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

`http://localhost:5173`

## 🔗 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Backend welcome endpoint |
| GET | `/health` | Check backend health |
| POST | `/upload` | Upload a PDF document |
| POST | `/ask` | Ask questions about uploaded notes |
| POST | `/agent` | Process questions through the AI agent |
| `/voice` | Voice router | Voice-related functionality |

## 🔄 How It Works

1. User uploads a PDF document.
2. Backend extracts text from the document.
3. Document content is divided into smaller chunks.
4. Relevant embeddings are stored in ChromaDB.
5. User submits a question.
6. The RAG pipeline retrieves relevant document content.
7. Retrieved context is sent to the AI model.
8. AI generates a response based on the retrieved information.
9. The answer is displayed in the frontend.

## 🎯 Project Objective

The main objective of Ask My Notes is to make learning and information retrieval easier by allowing users to interact directly with their study materials and documents using AI.

## 🚀 Future Enhancements

- Support for multiple document formats.
- Chat history and conversation memory.
- Improved document citations and source references.
- Multi-document question answering.
- Cloud deployment.
- Enhanced voice-based interaction.

## 👩‍💻 Developer

**Dayana Shiju**

B.Tech Computer Science and Engineering

GitHub: [@dayanashiju](https://github.com/dayanashiju)

---

⭐ If you find this project useful, consider giving the repository a star!
