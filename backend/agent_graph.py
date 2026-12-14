
# agent_graph.py - LangGraph agent with memory

from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage
from langgraph.graph import StateGraph, MessagesState, START
from langgraph.prebuilt import ToolNode, tools_condition
from langgraph.checkpoint.memory import InMemorySaver

from tools import SYSTEM_PROMPT, search_notes, calculate, today, add_task

# Load environment variables
load_dotenv()

# Define tools
tools = [search_notes, calculate, today, add_task]

# Initialize LLM
llm = ChatGroq(
    model="openai/gpt-oss-120b",
    temperature=0
).bind_tools(tools)


# NODE 1: THINK
def think(state: MessagesState):
    reply = llm.invoke(
        [SystemMessage(SYSTEM_PROMPT)] + state["messages"]
    )
    return {"messages": [reply]}


# BUILD LANGGRAPH
graph = StateGraph(MessagesState)

graph.add_node("think", think)
graph.add_node("tools", ToolNode(tools))

graph.add_edge(START, "think")
graph.add_conditional_edges("think", tools_condition)
graph.add_edge("tools", "think")

# Compile with memory
study_graph = graph.compile(
    checkpointer=InMemorySaver()
)


# CHAT WITH MEMORY
if __name__ == "__main__":

    chat = {
        "configurable": {
            "thread_id": "student-1"
        }
    }

    while True:

        question = input("\nYou: ")

        if question.lower() in ("quit", "exit"):
            break

        user_msg = {
            "messages": [
                {"role": "user", "content": question}
            ]
        }

        for event in study_graph.stream(
            user_msg,
            chat,
            stream_mode="updates"
        ):

            for node, update in event.items():

                last = update["messages"][-1]

                if node == "tools":
                    print(f"  👀 [tools] {last.content[:80]}")

                elif last.tool_calls:
                    print(
                        "  🛠 [think] wants:",
                        [c["name"] for c in last.tool_calls]
                    )

                else:
                    print("Agent:", last.content)
