
import React, { useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import PageHeader from '../components/PageHeader';
import ChatBubble from '../components/ChatBubble';
import { useAuth } from '../context/AuthContext';

const AI_SERVICE_URL = 'http://localhost:8000';

export default function AiQuery() {
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [language, setLanguage] = useState(user?.preferredLanguage || 'auto');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioStatus, setAudioStatus] = useState('stopped');

  const bottomRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioRef = useRef(null);
  const streamRef = useRef(null);
  const playbackUrlRef = useRef(null);

  useEffect(() => {
    api.get('/ai/history').then((res) => {
      const history = [...res.data].reverse().flatMap((q) => ([
        { text: q.originalQuestion, isUser: true },
        {
          text: q.finalAnswer,
          isUser: false,
          detectedLanguage: q.detectedLanguage,
        },
      ]));

      setMessages(history.length ? history : [{
        text: 'Hi! Ask me anything about crops, irrigation, fertilizers, pests or schemes - in English, Tamil or Telugu.',
        isUser: false,
      }]);
    }).catch(() => {
      setMessages([{
        text: 'Hi! Ask me anything about farming - in English, Tamil or Telugu.',
        isUser: false,
      }]);
    });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Stop audio and release browser resources when leaving this page.
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }

      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());

      if (playbackUrlRef.current) {
        URL.revokeObjectURL(playbackUrlRef.current);
      }
    };
  }, []);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setAudioStatus('stopped');
  };

  const playAudio = async (audioUrl) => {
    try {
      stopPlayback();

      const response = await fetch(`${AI_SERVICE_URL}${audioUrl}`);
      if (!response.ok) {
        throw new Error('Could not retrieve generated audio.');
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      if (playbackUrlRef.current) {
        URL.revokeObjectURL(playbackUrlRef.current);
      }

      playbackUrlRef.current = objectUrl;

      const audio = new Audio(objectUrl);
      audioRef.current = audio;

      audio.onended = () => setAudioStatus('stopped');
      audio.onerror = () => setAudioStatus('stopped');

      await audio.play();
      setAudioStatus('playing');
    } catch (error) {
      console.error('Audio playback error:', error);
      setAudioStatus('stopped');
      alert('Unable to play the generated audio. Please check the AI service.');
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!question.trim() || loading) return;

    const userMsg = { text: question.trim(), isUser: true };
    setMessages((m) => [...m, userMsg]);
    setQuestion('');
    setLoading(true);

    try {
      const res = await api.post('/ai/ask', {
        question: userMsg.text,
        language,
      });

      setMessages((m) => [...m, {
        text: res.data.finalAnswer,
        isUser: false,
        detectedLanguage: res.data.detectedLanguage,
      }]);
    } catch (err) {
      setMessages((m) => [...m, {
        text: 'Sorry, something went wrong. Please make sure the AI service is running.',
        isUser: false,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        alert('Your browser does not support audio recording.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setRecording(false);

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType,
        });

        if (!audioBlob.size) {
          alert('No audio was recorded. Please try again.');
          return;
        }

        const extension = recorder.mimeType.includes('webm') ? 'webm' : 'ogg';
        const formData = new FormData();
        formData.append('file', audioBlob, `recording.${extension}`);
        formData.append('language', language);

        setLoading(true);

        try {
          const response = await api.post('/voice/query', formData);
          const result = response.data;

          if (result.originalQuestion) {
            setMessages((m) => [...m, {
              text: result.originalQuestion,
              isUser: true,
            }]);
          }

          setMessages((m) => [...m, {
            text: result.finalAnswer,
            isUser: false,
            detectedLanguage: result.detectedLanguage,
          }]);

          if (result.audioUrl) {
            const audioUrl = new URL(result.audioUrl, window.location.origin);
            await playAudio(audioUrl.pathname);
          }
        } catch (error) {
          console.error('Voice query error:', error);
          setMessages((m) => [...m, {
            text: 'Sorry, I could not process your voice. Please try again.',
            isUser: false,
          }]);
        } finally {
          setLoading(false);
        }
      };

      recorder.start();
      setRecording(true);
    } catch (error) {
      console.error('Microphone error:', error);
      alert('Microphone access failed. Please allow microphone permission in your browser.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const togglePause = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audioStatus === 'playing') {
      audio.pause();
      setAudioStatus('paused');
    } else if (audioStatus === 'paused') {
      audio.play()
        .then(() => setAudioStatus('playing'))
        .catch((error) => console.error('Resume playback error:', error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Ask AI 🤖"
        subtitle="Multilingual farming assistant with voice support"
      />

      <div className="card" style={{
        display: 'flex',
        flexDirection: 'column',
        height: '65vh',
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginBottom: 10,
        }}>
          <select
            className="form-select"
            style={{ width: 200 }}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={recording || loading}
          >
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
                <div style={{
                  textAlign: 'left',
                  marginTop: -8,
                  marginBottom: 10,
                }}>
                  <span className="badge badge-blue">
                    Detected: {m.detectedLanguage}
                  </span>
                </div>
              )}
            </div>
          ))}

          {loading && <ChatBubble text="Thinking..." isUser={false} />}
          <div ref={bottomRef} />
        </div>

        {recording && (
          <div style={{
            color: '#dc3545',
            fontWeight: 600,
            marginTop: 10,
          }}>
            🔴 Recording... Speak now.
          </div>
        )}

        <form onSubmit={handleSend} style={{
          display: 'flex',
          gap: 10,
          marginTop: 12,
        }}>
          <input
            className="form-input"
            placeholder="Ask about crops, irrigation, pests..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={loading || recording}
          />

          <button
            className="btn btn-primary"
            type="submit"
            disabled={loading || recording || !question.trim()}
          >
            Send
          </button>

          {!recording ? (
            <button
              className="btn btn-success"
              type="button"
              onClick={startRecording}
              disabled={loading}
              title="Start voice recording"
            >
              🎤
            </button>
          ) : (
            <button
              className="btn btn-danger"
              type="button"
              onClick={stopRecording}
              title="Stop recording and send"
            >
              ⏹
            </button>
          )}
        </form>

        {audioRef.current && audioStatus !== 'stopped' && (
          <div style={{
            display: 'flex',
            gap: 10,
            marginTop: 12,
            alignItems: 'center',
          }}>
            <span style={{ fontWeight: 600 }}>🔊 Voice response:</span>

            <button
              className="btn btn-outline-primary"
              type="button"
              onClick={togglePause}
            >
              {audioStatus === 'playing' ? '⏸ Pause' : '▶ Resume'}
            </button>

            <button
              className="btn btn-outline-danger"
              type="button"
              onClick={stopPlayback}
            >
              ⏹ Stop
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
