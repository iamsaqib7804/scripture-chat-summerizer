import React, { useEffect, useState } from "react";
import { X, Download, ExternalLink } from "lucide-react";

// Map each scripture to its PDF path
const scripturePDFs = {
  Quran: "/pdfs/quran-sharif.pdf",
  Gita: "/pdfs/gita.pdf",
  Bible: "/pdfs/bible.pdf",
};

// Map each scripture to a description
const scriptureDescriptions = {
  Quran: "The holy book of Islam, revealed to Prophet Muhammad ﷺ",
  Gita: "A 700-verse Hindu scripture that is part of the epic Mahabharata",
  Bible: "The sacred scriptures of Christianity, consisting of the Old and New Testaments"
};

export default function Book({ selectedScripture, onExit }) {
  const [pdfUrl, setPdfUrl] = useState("");

  useEffect(() => {
    if (selectedScripture && scripturePDFs[selectedScripture]) {
      setPdfUrl(scripturePDFs[selectedScripture]);
    }
  }, [selectedScripture]);

  if (!selectedScripture) return null;

  const handleDownload = () => {
    if (pdfUrl) {
      const link = document.createElement('a');
      link.href = pdfUrl;
      link.download = `${selectedScripture}.pdf`;
      link.click();
    }
  };

  const handleOpenInNewTab = () => {
    if (pdfUrl) {
      window.open(pdfUrl, '_blank');
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-700 overflow-hidden">
      {/* Header with scripture info and controls */}
      <div className="flex justify-between items-center p-4 bg-gray-800 border-b border-gray-600">
        <div className="flex-1">
          <h2 className="text-xl font-bold text-blue-400">{selectedScripture}</h2>
          <p className="text-sm text-gray-400">{scriptureDescriptions[selectedScripture]}</p>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            className="flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-500 rounded-md text-white text-sm transition-colors"
            title="Download PDF"
          >
            <Download size={16} />
            Download
          </button>
          
          <button
            onClick={handleOpenInNewTab}
            className="flex items-center gap-1 px-3 py-1 bg-green-600 hover:bg-green-500 rounded-md text-white text-sm transition-colors"
            title="Open in new tab"
          >
            <ExternalLink size={16} />
            New Tab
          </button>
          
          <button
            onClick={onExit}
            className="flex items-center gap-1 px-3 py-1 bg-red-600 hover:bg-red-500 rounded-md text-white text-sm transition-colors"
            title="Close viewer"
          >
            <X size={16} />
            Close
          </button>
        </div>
      </div>

      {/* PDF Viewer */}
      <div className="flex-1 p-4">
        {pdfUrl ? (
          <div className="w-full h-full rounded-lg overflow-hidden bg-white">
            <iframe
              src={pdfUrl}
              title={selectedScripture}
              className="w-full h-full"
              frameBorder="0"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <X size={48} className="mb-4 text-red-500" />
            <p className="text-lg mb-2">PDF not found</p>
            <p className="text-sm">The {selectedScripture} PDF could not be loaded</p>
          </div>
        )}
      </div>

      {/* Footer with navigation tips */}
      <div className="p-3 bg-gray-800 border-t border-gray-600 text-center text-xs text-gray-500">
        <p>Use the toolbar in the PDF viewer to navigate, zoom, and search within the document</p>
      </div>
    </div>
  );
}