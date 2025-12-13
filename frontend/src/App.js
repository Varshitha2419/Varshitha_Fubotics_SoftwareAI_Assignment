import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';
import './App.css';

const API_URL =
  process.env.REACT_APP_API_URL ||
  'https://sagarp-ai-chat-backend.vercel.app/api';

function App() {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // ✅ LOAD CHAT HISTORY FROM BACKEND ON PAGE LOAD
  useEffect(() => {
    fetchHistory();
    checkAPIConnection();
  }, []);

  const checkAPIConnection = async () => {
    try {
      await axios.get(`${API_URL.replace('/api', '')}/api/health`);
      console.log('✅ Backend connected');
    } catch (err) {
      setError('Backend is not reachable');
    }
  };

  // ✅ Fetch history ONLY from backend
  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API_URL}/chat/history`);
      setMessages(res.data);
      setError(null);
    } catch (err) {
      setError('Failed to load chat history from backend');
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userText = inputMessage;
    setInputMessage('');
    setLoading(true);
    setError(null);

    try {
      const res = await axios.post(`${API_URL}/chat/message`, {
        content: userText
      });

      setMessages((prev) => [
        ...prev,
        res.data.userMessage,
        res.data.aiMessage
      ]);
    } catch (err) {
      setError('Failed to send message');
      setInputMessage(userText);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Clear history ONLY from backend
  const clearHistory = async () => {
    if (!window.confirm('Clear all chat history?')) return;

    try {
      await axios.delete(`${API_URL}/chat/history`);
      setMessages([]);
      setError(null);
    } catch (err) {
      setError('Failed to clear history');
    }
  };

  return (
    <div className="app">
      <div className="chat-container">
        <div className="chat-header">
          <h1>🤖 AI Chat Bot</h1>
          <button onClick={clearHistory} className="clear-btn">🗑️</button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <div className="messages-container">
          {messages.length === 0 ? (
            <div className="empty-state">
              <h2>👋 Hello!</h2>
              <p>Start chatting with the AI</p>
            </div>
          ) : (
            messages.map((msg, index) => (
              <div
                key={index}
                className={`message ${
                  msg.role === 'user' ? 'user-message' : 'ai-message'
                }`}
              >
                <div className="message-avatar">
                  {msg.role === 'user' ? '👤' : '🤖'}
                </div>
                <div className="message-content">
                  <div className="message-text">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        code({ inline, className, children, ...props }) {
                          const match = /language-(\w+)/.exec(className || '');
                          return !inline && match ? (
                            <SyntaxHighlighter
                              style={vscDarkPlus}
                              language={match[1]}
                              PreTag="div"
                              {...props}
                            >
                              {String(children).replace(/\n$/, '')}
                            </SyntaxHighlighter>
                          ) : (
                            <code {...props}>{children}</code>
                          );
                        },
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                  <div className="message-time">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="message ai-message">
              <div className="message-avatar">🤖</div>
              <div className="typing-indicator">
                <span></span><span></span><span></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={sendMessage} className="input-container">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Type your message..."
            disabled={loading}
            className="message-input"
          />
          <button
            type="submit"
            disabled={loading || !inputMessage.trim()}
            className="send-btn"
          >
            ➤
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;
