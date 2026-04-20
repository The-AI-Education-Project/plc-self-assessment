import { useState } from 'react';
import { Copy, Code, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { profile } = useAuth();
  const [copied, setCopied] = useState(false);

  // Generate the embed URL dynamically based on where the app is hosted
  const embedUrl = `${window.location.origin}/assess?embed=true`;
  const iframeCode = `<iframe\n  src="${embedUrl}"\n  width="100%"\n  height="800"\n  frameborder="0"\n  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"\n  style="border: 1px solid #E5E7EB; border-radius: 12px; background: #F9FAFB;"\n  allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"\n></iframe>`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(iframeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (profile?.role === 'user') {
    return <div className="p-8 text-center text-gray-500">You do not have permission to view this page.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="border-b border-gray-200 pb-6 mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Settings & Embed</h1>
        <p className="mt-2 text-gray-500">
          Configure external integrations and embed the self-assessment tool into your Google Sites or other platforms.
        </p>
      </header>

      <div className="bg-white p-6 md:p-8 rounded-xl border border-gray-200">
        <h3 className="text-lg font-bold text-gray-900 mb-2">Embed / Share the Tool</h3>
        <p className="text-sm text-gray-500 mb-6">
          Use this HTML iframe code to embed the self-assessment form seamlessly into a Google Site, Canvas, or any other web platform that supports custom HTML code.
        </p>
        
        <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm text-gray-300 relative overflow-x-auto">
          <pre>{iframeCode}</pre>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={copyToClipboard}
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors"
          >
            {copied ? (
              <><CheckCircle2 className="w-4 h-4 mr-2 text-green-500" /> Copied!</>
            ) : (
              <><Copy className="w-4 h-4 mr-2" /> Copy Embed Code</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
