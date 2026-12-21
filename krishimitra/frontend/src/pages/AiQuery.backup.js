import React, { useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import PageHeader from '../components/PageHeader';
import ChatBubble from '../components/ChatBubble';
import { useAuth } from '../context/AuthContext';

/**
 * Module: AI Chat with RAG + Multilingual Query Interface (plain REST).
 * The backend (AiQueryService.java) automatically sends the farmer's last
 * few Q&A turns to the Python AI service as conversation memory/context,
 * so follow-up questions like "how much water does it need?" still work
 * even without a live socket connection - it just costs one REST round
 * trip per message instead of a push event.
 */
export default function AiQuery() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [language, setLanguage] = useState(user?.preferredLanguage || 'auto');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  // Load previous chat history on page load, so it survives refreshes
  useEffect(() => {
    api.get('/ai/history').then((res) => {
      const history = [...res.data].reverse().flatMap((q) => ([
        { text: q.originalQuestion, isUser: true },
        { text: q.finalAnswer, isUser: false, detectedLanguage: q.detectedLanguage },
      ]));
      setMessages(history.length ? history : [
        { text: 'Hi! Ask me anything about crops, irrigation, fertilizers, pests or schemes - in English, Tamil or Telugu. I\'ll remember our conversation as we go.', isUser: false },
      ]);
    }).catch(() => {
      setMessages([{ text: 'Hi! Ask me anything about farming - in English, Tamil or Telugu.', isUser: false }]);
    });
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    const userMsg = { text: question, isUser: true };
    setMessages((m) => [...m, userMsg]);
    setQuestion('');
    setLoading(true);

    try {
      const res = await api.post('/ai/ask', { question: userMsg.text, language });
      setMessages((m) => [...m, {
        text: res.data.finalAnswer,
        isUser: false,
        detectedLanguage: res.data.detectedLanguage,
      }]);
    } catch (err) {
      setMessages((m) => [...m, { text: 'Sorry, something went wrong. Please make sure the AI service is running.', isUser: false }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Ask AI 🤖"
        subtitle="Multilingual RAG chatbot with memory — LangGraph + FAISS + Groq (Llama)"
      />

      <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '65vh' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
          <select className="form-select" style={{ width: 200 }} value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="auto">Auto-detect language</option>
            <option value="English">Reply in English</option>
            <option value="Tamil">Reply in Tamil</option>
            <option value="Telugu">Reply in Telugu</option>
          </select>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 8 }}>
          {messages.map((m, i) => (
            <div key={i}>
              <ChatBubble text={m.text} isUser={m.isUser} />
              {!m.isUser && m.detectedLanguage && (
                <div style={{ textAlign: 'left', marginTop: -8, marginBottom: 10 }}>
                  <span className="badge badge-blue">Detected: {m.detectedLanguage}</span>
                </div>
              )}
            </div>
          ))}
          {loading && <ChatBubble text="Thinking..." isUser={false} />}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} style={{ display: 'flex', gap: 10, marginTop: 12 }}>
          <input
            className="form-input"
            placeholder="e.g. பருத்தியில் பேன் பூச்சியை எப்படி கட்டுப்படுத்துவது?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button className="btn btn-primary" type="submit" disabled={loading}>Send</button>
        </form>
      </div>
    </div>
  );
}
