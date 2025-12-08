import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function Home() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const createSession = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:3000/api/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      navigate(`/session/${data.sessionId}`);
    } catch (error) {
      console.error('Error creating session:', error);
      alert('Failed to create session. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      backgroundColor: '#1e1e1e',
      color: '#ffffff',
    }}>
      <h1 style={{ fontSize: '3rem', marginBottom: '1rem' }}>
        Coding Interview Platform
      </h1>
      <p style={{ fontSize: '1.2rem', marginBottom: '2rem', color: '#a0a0a0' }}>
        Real-time collaborative code editor
      </p>
      <button
        onClick={createSession}
        disabled={loading}
        style={{
          padding: '1rem 2rem',
          fontSize: '1.2rem',
          backgroundColor: '#007acc',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          cursor: loading ? 'not-allowed' : 'pointer',
          transition: 'background-color 0.3s',
        }}
        onMouseOver={(e) => !loading && (e.target.style.backgroundColor = '#005a9e')}
        onMouseOut={(e) => !loading && (e.target.style.backgroundColor = '#007acc')}
      >
        {loading ? 'Creating...' : 'Create New Session'}
      </button>
    </div>
  );
}

export default Home;
