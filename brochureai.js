import React, { useState, useEffect } from 'react';
import { FileText, Sparkles, Download, Loader2, Globe, Save, History, Trash2 } from 'lucide-react';

export default function BrochureGenerator() {
  const [url, setUrl] = useState('');
  const [instructions, setInstructions] = useState('');
  const [brochure, setBrochure] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedBrochures, setSavedBrochures] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  // Supabase configuration - USER NEEDS TO ADD THEIR CREDENTIALS
  const SUPABASE_URL = 'YOUR_SUPABASE_URL'; // Replace with your Supabase URL
  const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY'; // Replace with your Supabase anon key

  useEffect(() => {
    loadSavedBrochures();
  }, []);

  const loadSavedBrochures = async () => {
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/brochures?select=*&order=created_at.desc`, {
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setSavedBrochures(data);
      }
    } catch (err) {
      console.error('Failed to load brochures:', err);
    }
  };

  const generateBrochure = async () => {
    if (!url.trim()) {
      setError('Please enter a company website URL');
      return;
    }

    setLoading(true);
    setError('');
    setBrochure(null);

    try {
      // Search for company information
      const searchResponse = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          tools: [{
            type: 'web_search_20250305',
            name: 'web_search'
          }],
          messages: [{
            role: 'user',
            content: `Find key information about the company at ${url}: name, tagline, main products/services, and unique value proposition.`
          }]
        })
      });

      const searchData = await searchResponse.json();
      let companyInfo = searchData.content.filter(b => b.type === 'text').map(b => b.text).join('\n');

      // Generate concise brochure
      const prompt = `Create a SHORT, CLEAN marketing brochure (max 150 words) using this company info. Format as JSON with this structure:
{
  "companyName": "Name",
  "tagline": "One sentence tagline",
  "description": "2-3 sentence overview",
  "highlights": ["Benefit 1", "Benefit 2", "Benefit 3"],
  "cta": "Call to action"
}

${instructions ? `Additional instructions: ${instructions}\n` : ''}
Company info: ${companyInfo}

Return ONLY valid JSON, no markdown.`;

      const brochureResponse = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{ role: 'user', content: prompt }]
        })
      });

      const brochureData = await brochureResponse.json();
      let brochureText = brochureData.content.filter(b => b.type === 'text').map(b => b.text).join('');
      
      // Clean JSON response
      brochureText = brochureText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const parsedBrochure = JSON.parse(brochureText);
      
      setBrochure({ ...parsedBrochure, url });

    } catch (err) {
      setError('Failed to generate brochure. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const saveBrochure = async () => {
    if (!brochure) return;

    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/brochures`, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          company_name: brochure.companyName,
          url: brochure.url,
          data: brochure,
          created_at: new Date().toISOString()
        })
      });

      if (response.ok) {
        alert('Brochure saved successfully!');
        loadSavedBrochures();
      }
    } catch (err) {
      alert('Failed to save brochure');
    }
  };

  const deleteBrochure = async (id) => {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/brochures?id=eq.${id}`, {
        method: 'DELETE',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        }
      });
      loadSavedBrochures();
    } catch (err) {
      console.error('Failed to delete');
    }
  };

  const downloadBrochure = () => {
    if (!brochure) return;
    const content = `${brochure.companyName}\n${brochure.tagline}\n\n${brochure.description}\n\nKey Highlights:\n${brochure.highlights.map(h => `• ${h}`).join('\n')}\n\n${brochure.cta}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${brochure.companyName.replace(/\s+/g, '-')}-brochure.txt`;
    a.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-800">Brochure AI</h1>
          </div>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            <History className="w-4 h-4" />
            History
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Input Panel */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm p-6 sticky top-6">
              <h2 className="font-semibold text-gray-800 mb-4">Generate Brochure</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Website URL
                  </label>
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://company.com"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Instructions (Optional)
                  </label>
                  <textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="E.g., Focus on B2B, formal tone..."
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-sm"
                  />
                </div>

                <button
                  onClick={generateBrochure}
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:bg-gray-400 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Generate
                    </>
                  )}
                </button>

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">
                    {error}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Brochure Display */}
          <div className="lg:col-span-2">
            {brochure ? (
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-12 text-white">
                  <h1 className="text-4xl font-bold mb-3">{brochure.companyName}</h1>
                  <p className="text-xl text-blue-100">{brochure.tagline}</p>
                </div>

                <div className="p-8">
                  <div className="mb-8">
                    <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">About</h2>
                    <p className="text-gray-700 leading-relaxed">{brochure.description}</p>
                  </div>

                  <div className="mb-8">
                    <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Key Highlights</h2>
                    <div className="grid gap-3">
                      {brochure.highlights.map((highlight, i) => (
                        <div key={i} className="flex items-start gap-3 bg-blue-50 px-4 py-3 rounded-lg">
                          <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-semibold flex-shrink-0 mt-0.5">
                            {i + 1}
                          </div>
                          <p className="text-gray-700">{highlight}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 rounded-lg mb-6">
                    <p className="text-gray-800 font-medium">{brochure.cta}</p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={downloadBrochure}
                      className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2.5 rounded-lg hover:bg-green-700 transition-colors font-medium"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </button>
                    <button
                      onClick={saveBrochure}
                      className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                      <Save className="w-4 h-4" />
                      Save to Database
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-800 mb-2">No Brochure Yet</h3>
                <p className="text-gray-500">Enter a website URL and click Generate to create a brochure</p>
              </div>
            )}
          </div>
        </div>

        {/* History Modal */}
        {showHistory && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
              <div className="px-6 py-4 border-b flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-800">Saved Brochures</h2>
                <button
                  onClick={() => setShowHistory(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              <div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
                {savedBrochures.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No saved brochures yet</p>
                ) : (
                  <div className="space-y-3">
                    {savedBrochures.map((item) => (
                      <div key={item.id} className="border rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-800">{item.company_name}</h3>
                            <p className="text-sm text-gray-500">{item.url}</p>
                            <p className="text-xs text-gray-400 mt-1">
                              {new Date(item.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <button
                            onClick={() => deleteBrochure(item.id)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
