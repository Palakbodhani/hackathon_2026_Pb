import React, { useState } from 'react';
import './index.css';

function App() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [useMock, setUseMock] = useState(false);
  const [mockType, setMockType] = useState('recipe_mock');
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!file && !useMock) {
      setError('Please select a file to upload.');
      return;
    }
    
    setError('');
    setLoading(true);
    setResult(null);

    const formData = new FormData();
    if (file) {
      formData.append('file', file);
    } else {
      formData.append('file', new Blob(['mock'], { type: 'image/jpeg' }), 'mock.jpg');
    }
    
    formData.append('use_mock', useMock);
    formData.append('mock_type', mockType);

    try {
      const response = await fetch('http://localhost:8000/analyze', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error(`Error: ${response.statusText}`);
      }
      
      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.85; 
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    } else {
      alert('Speech synthesis is not supported in this browser.');
    }
  };

  const renderShoppingList = (list) => {
    const speechText = 'Here is your heart healthy shopping list. ' + list.items.map(item => `Instead of ${item.original_ingredient}, buy ${item.healthy_alternative}.`).join(' ');
    
    return (
      <div className="result-container" style={{ border: '4px solid #003366', padding: '20px', borderRadius: '12px', marginTop: '20px' }}>
        <h2>Heart-Healthy Shopping List</h2>
        <button onClick={() => speakText(speechText)} style={{ marginBottom: '20px' }}>
          🔊 Speak to me
        </button>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {list.items.map((item, index) => (
            <label key={index} style={{ display: 'flex', alignItems: 'flex-start', borderBottom: '2px solid #ccc', paddingBottom: '15px' }}>
              <input type="checkbox" style={{ marginTop: '10px', marginRight: '25px' }} />
              <div>
                <div style={{ fontWeight: 'bold' }}>Swap: <span style={{ textDecoration: 'line-through', color: '#666' }}>{item.original_ingredient}</span></div>
                <div style={{ color: '#003366', fontWeight: 'bold', fontSize: '28px' }}>For: {item.healthy_alternative}</div>
                <div style={{ fontStyle: 'italic', fontSize: '20px', marginTop: '5px' }}>Why: {item.reasoning}</div>
              </div>
            </label>
          ))}
        </div>
      </div>
    );
  };

  const renderIdentityCard = (card) => {
    const speechText = `This photo shows ${card.who}. It was taken at ${card.where}, around the ${card.when}. ${card.context}`;
    
    return (
      <div className="result-container" style={{ border: '4px solid #003366', padding: '20px', borderRadius: '12px', marginTop: '20px', backgroundColor: '#e6f2ff' }}>
        <h2>Memory Recall Card</h2>
        <button onClick={() => speakText(speechText)} style={{ marginBottom: '20px' }}>
          🔊 Speak to me
        </button>
        <div style={{ display: 'grid', gap: '20px', fontSize: '26px' }}>
          <div><strong>👥 Who:</strong> {card.who}</div>
          <div><strong>📍 Where:</strong> {card.where}</div>
          <div><strong>⏳ When:</strong> {card.when}</div>
          <div style={{ borderTop: '4px dashed #003366', paddingTop: '15px' }}><strong>💭 Context:</strong> {card.context}</div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '20px' }}>
      <h1 style={{ fontSize: '56px', textAlign: 'center', borderBottom: '6px solid #003366', paddingBottom: '20px', marginBottom: '40px' }}>
        Dadi's Digital Lens
      </h1>
      
      <div style={{ backgroundColor: '#ffffff', border: '6px dashed #003366', padding: '40px', borderRadius: '16px', textAlign: 'center' }}>
        <h2>Upload Memory (Photo / Audio)</h2>
        <input 
          type="file" 
          accept="image/*, audio/*" 
          onChange={handleFileChange} 
          style={{ display: 'block', margin: '30px auto' }}
        />
        
        <div style={{ marginTop: '30px' }}>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '28px', fontWeight: 'bold' }}>
            <input 
              type="checkbox" 
              checked={useMock} 
              onChange={(e) => setUseMock(e.target.checked)} 
            />
            Use Mock Mode (Testing)
          </label>
        </div>

        {useMock && (
          <div style={{ marginTop: '25px', display: 'flex', justifyContent: 'center', gap: '30px' }}>
            <label style={{ display: 'flex', alignItems: 'center' }}>
              <input 
                type="radio" 
                value="recipe_mock" 
                checked={mockType === 'recipe_mock'} 
                onChange={(e) => setMockType(e.target.value)} 
              />
              Mock Recipe
            </label>
            <label style={{ display: 'flex', alignItems: 'center' }}>
              <input 
                type="radio" 
                value="photo_mock" 
                checked={mockType === 'photo_mock'} 
                onChange={(e) => setMockType(e.target.value)} 
              />
              Mock Photo
            </label>
          </div>
        )}

        <button 
          onClick={handleAnalyze} 
          disabled={loading} 
          style={{ marginTop: '40px', padding: '20px 50px', fontSize: '32px' }}
        >
          {loading ? 'Analyzing...' : 'Analyze Image'}
        </button>
        
        {error && <div style={{ color: '#d9534f', marginTop: '20px', fontWeight: 'bold', fontSize: '28px' }}>{error}</div>}
      </div>

      {result && (
        <div style={{ marginTop: '50px' }}>
          {result.type === 'shopping_list' && result.shopping_list && renderShoppingList(result.shopping_list)}
          {result.type === 'identity_card' && result.identity_card && renderIdentityCard(result.identity_card)}
        </div>
      )}
    </div>
  );
}

export default App;
