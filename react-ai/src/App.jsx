import React, { useState, useRef, useEffect } from "react";
import { Send, Trash2, MessageSquare, Plus } from "lucide-react";

const API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=AIzaSyDpc6h6LTZ_IZINPzYSae7jU0JAAmzWcUA";

function App() {
  const [question, setQuestion] = useState("");
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentConversation?.messages]);

  const createNewConversation = () => {
    const newConv = {
      id: Date.now(),
      title: "New Conversation",
      messages: [],
      createdAt: new Date().toISOString(),
    };
    setConversations((prev) => [newConv, ...prev]);
    setCurrentConversation(newConv);
  };

  const updateConversationTitle = (convId, firstMessage) => {
    if (!firstMessage) return;
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === convId
          ? {
              ...conv,
              title:
                firstMessage.length > 30
                  ? firstMessage.substring(0, 30) + "..."
                  : firstMessage,
            }
          : conv
      )
    );
    if (currentConversation?.id === convId) {
      setCurrentConversation((prev) =>
        prev
          ? {
              ...prev,
              title:
                firstMessage.length > 30
                  ? firstMessage.substring(0, 30) + "..."
                  : firstMessage,
            }
          : prev
      );
    }
  };

  const askQuestion = async () => {
    if (!question.trim()) return;
    const trimmedQuestion = question.trim();
    let activeConv = currentConversation;

    if (!activeConv) {
      activeConv = {
        id: Date.now(),
        title: "New Conversation",
        messages: [],
        createdAt: new Date().toISOString(),
      };
      setConversations((prev) => [activeConv, ...prev]);
      setCurrentConversation(activeConv);
    }

    const userMessage = {
      id: Date.now(),
      type: "user",
      content: trimmedQuestion,
      timestamp: new Date().toISOString(),
    };

    let updatedConv = {
      ...activeConv,
      messages: [...(activeConv.messages || []), userMessage],
    };

    // ✅ Title auto-update fix
    if (
      updatedConv.messages.length === 1 &&
      updatedConv.title === "New Conversation"
    ) {
      updateConversationTitle(activeConv.id, trimmedQuestion);
    }

    setCurrentConversation(updatedConv);
    setConversations((prev) =>
      prev.map((conv) => (conv.id === activeConv.id ? updatedConv : conv))
    );

    setQuestion("");
    setIsLoading(true);

    try {
      const payload = {
        contents: [
          {
            role: "user",
            parts: [{ text: trimmedQuestion }],
          },
        ],
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error(`API Error: ${response.status}`);

      const data = await response.json();

      let aiResponse =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "Sorry, I could not generate a response.";

      const assistantMessage = {
        id: Date.now() + 1,
        type: "assistant",
        content: aiResponse,
        timestamp: new Date().toISOString(),
      };

      const finalConv = {
        ...updatedConv,
        messages: [...updatedConv.messages, assistantMessage],
      };

      setCurrentConversation(finalConv);
      setConversations((prev) =>
        prev.map((conv) => (conv.id === activeConv.id ? finalConv : conv))
      );
    } catch (apiError) {
      console.error("API Error:", apiError);
      const errorMessage = {
        id: Date.now() + 1,
        type: "error",
        content: `Error: ${
          apiError.message ||
          "Failed to get response from AI. Please check your API configuration."
        }`,
        timestamp: new Date().toISOString(),
      };
      const errorConv = {
        ...updatedConv,
        messages: [...updatedConv.messages, errorMessage],
      };
      setCurrentConversation(errorConv);
      setConversations((prev) =>
        prev.map((conv) => (conv.id === activeConv.id ? errorConv : conv))
      );
    } finally {
      setIsLoading(false);
    }
  };

  const deleteConversation = (convId, e) => {
    if (e) e.stopPropagation();
    setConversations((prev) => prev.filter((conv) => conv.id !== convId));
    if (currentConversation?.id === convId) setCurrentConversation(null);
  };

  const clearAllHistory = () => {
    setConversations([]);
    setCurrentConversation(null);
  };

  const handleInputChange = (e) => setQuestion(e.target.value);
  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !isLoading) {
      e.preventDefault();
      askQuestion();
    }
  };

  return (
    <div className="flex h-screen bg-white">
      {/* Sidebar */}
      <div className="w-64 bg-gray-50 border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <button
            onClick={createNewConversation}
            className="w-full flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-lg font-medium"
          >
            <Plus size={16} />
            New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {conversations.length > 0 ? (
            conversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => setCurrentConversation(conv)}
                className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer mb-1 ${
                  currentConversation?.id === conv.id
                    ? "bg-orange-100 text-orange-800"
                    : "hover:bg-gray-100"
                }`}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <MessageSquare
                    size={16}
                    className="text-gray-400 flex-shrink-0"
                  />
                  <span className="text-sm truncate">
                    {conv.title || "Untitled"}
                  </span>
                </div>
                <button
                  onClick={(e) => deleteConversation(conv.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-100 hover:text-red-600 rounded"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          ) : (
            <div className="text-center text-gray-500 text-sm p-4">
              No conversations yet
            </div>
          )}
        </div>
        {conversations.length > 0 && (
          <div className="p-4 border-t border-gray-200">
            <button
              onClick={clearAllHistory}
              className="w-full flex items-center justify-center gap-2 text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg font-medium"
            >
              <Trash2 size={16} />
              Clear All History
            </button>
          </div>
        )}
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {currentConversation ? (
          <>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-3xl mx-auto space-y-6">
                {currentConversation.messages?.length > 0 ? (
                  currentConversation.messages.map((message) => (
                    <div key={message.id} className="flex gap-4">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium ${
                          message.type === "user"
                            ? "bg-orange-500"
                            : message.type === "error"
                            ? "bg-red-500"
                            : "bg-gray-600"
                        }`}
                      >
                        {message.type === "user"
                          ? "YOU"
                          : message.type === "error"
                          ? "!"
                          : "AI"}
                      </div>
                      <div className="flex-1 min-w-0 whitespace-pre-wrap break-words">
                        {message.content}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-500">
                    No messages yet. Start the conversation!
                  </div>
                )}
                {isLoading && (
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center text-white">
                      AI
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div
                        className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                        style={{ animationDelay: "0.1s" }}
                      ></div>
                      <div
                        className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                        style={{ animationDelay: "0.2s" }}
                      ></div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>

            <div className="border-t border-gray-200 p-6">
              <div className="max-w-3xl mx-auto relative">
                <textarea
                  value={question}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyPress}
                  placeholder="Send a message..."
                  className="w-full p-4 pr-12 border border-gray-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-orange-500"
                  rows={1}
                  disabled={isLoading}
                  style={{ minHeight: "56px", maxHeight: "200px" }}
                />
                <button
                  onClick={askQuestion}
                  disabled={isLoading || !question.trim()}
                  className="absolute right-2 bottom-2 p-2 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white rounded-lg"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center max-w-md">
              <div className="w-16 h-16 bg-orange-500 rounded-full flex items-center justify-center text-white text-xl font-bold mx-auto mb-4">
                AI
              </div>
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">
                Welcome to SBM AI
              </h1>
              <p className="text-gray-600 mb-6">
                Start a new conversation to begin chatting with AI
              </p>
              <button
                onClick={createNewConversation}
                className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-lg font-medium"
              >
                <Plus size={16} />
                Start New Chat
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
