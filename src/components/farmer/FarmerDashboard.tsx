import React, { useState, useEffect, useRef } from 'react';
import { Tractor, Plus, QrCode, Download, Printer, Mic, Upload } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { Batch } from '../../types';
import { DataManager } from '../../utils/dataManager';
import { productTypes } from '../../data/mockData';
import { useI18n, LanguageSwitcher } from '../../i18n';

interface FarmerDashboardProps {
  onBack: () => void;
}

export function FarmerDashboard({ onBack }: FarmerDashboardProps) {
  const { t, locale } = useI18n();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [voiceRecorded, setVoiceRecorded] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef<any>(null);
  const [activeVoiceField, setActiveVoiceField] = useState<
    '' | 'product' | 'variety' | 'quantity' | 'harvestDate' | 'farmLocation'
  >('');
  const [fieldTranscript, setFieldTranscript] = useState('');
  const [formData, setFormData] = useState({
    product: '',
    variety: '',
    quantity: '',
    harvestDate: '',
    farmLocation: '',
    photos: [] as string[]
  });

  // QR Modal state
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrBatchId, setQrBatchId] = useState<string | null>(null);
  const [qrValue, setQrValue] = useState('');
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    DataManager.initializeData();
    setBatches(DataManager.getBatchesByFarmer('farmer_1'));
  }, []);

  // Initialize Web Speech API recognition lazily on first use
  const getRecognition = () => {
    if (recognitionRef.current) return recognitionRef.current;
    const SpeechRecognitionImpl = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionImpl) return null;
    const r: any = new SpeechRecognitionImpl();
    const langMap: Record<string, string> = { 'en': 'en-US', 'hi': 'hi-IN', 'mr': 'mr-IN', 'or': 'or-IN' };
    r.lang = langMap[locale] || 'en-US';
    r.interimResults = true;
    r.continuous = true;
    r.onresult = (event: any) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }
      setTranscript(prev => (finalText ? (prev ? prev + ' ' : '') + finalText.trim() : prev));
      // Show interim text live
      if (interim) {
        // Replace only the interim portion visually via state suffix
        setInterimSuffix(interim);
      } else {
        setInterimSuffix('');
      }

      // If a field is active, directly populate it with the spoken text
      if (activeVoiceField) {
        const newFieldFinal = (fieldTranscript ? fieldTranscript + ' ' : '') + finalText.trim();
        const combinedLive = (newFieldFinal + (interim ? ' ' + interim : '')).trim();
        setFieldTranscript(newFieldFinal.trim());
        // no-op: we use interimSuffix for UI already
        setFormData(prev => {
          const next = { ...prev } as any;
          if (activeVoiceField === 'quantity') {
            const numeric = combinedLive.match(/\d+(?:\.\d+)?/);
            if (numeric) next.quantity = numeric[0];
          } else if (activeVoiceField === 'product') {
            const val = resolveProductValue(combinedLive);
            if (val) next.product = val;
          } else if (activeVoiceField === 'harvestDate') {
            const val = toDateInputValue(combinedLive);
            if (val) next.harvestDate = val;
          } else if (activeVoiceField === 'variety') {
            if (combinedLive) next.variety = combinedLive;
          } else if (activeVoiceField === 'farmLocation') {
            if (combinedLive) next.farmLocation = combinedLive;
          }
          return next;
        });
        return;
      }

      // Heuristic autofill when no field explicitly selected: only on final chunks
      if (finalText) {
        const text = (finalText || '').trim();
        const maybeProduct = resolveProductValue(text);
        const maybeDate = toDateInputValue(text);
        const maybeNumber = text.match(/\d+(?:\.\d+)?/);
        const looksLikeLocation = /\b(village|district|city|road|street|near|block)\b/i.test(text) || text.includes(',');
        setFormData(prev => {
          const next = { ...prev } as any;
          if (maybeProduct && !prev.product) {
            next.product = maybeProduct;
          } else if (maybeNumber && !prev.quantity) {
            next.quantity = maybeNumber[0];
          } else if (maybeDate && !prev.harvestDate) {
            next.harvestDate = maybeDate;
          } else if (looksLikeLocation && !prev.farmLocation) {
            next.farmLocation = text;
          } else if (!prev.variety) {
            next.variety = text;
          }
          return next;
        });
      }
    };
    r.onerror = () => {
      setIsListening(false);
    };
    r.onend = () => {
      setIsListening(false);
    };
    recognitionRef.current = r;
    return r;
  };

  const [interimSuffix, setInterimSuffix] = useState('');

  // Map spoken product names to available select options
  const resolveProductValue = (spoken: string) => {
    const text = spoken.trim().toLowerCase();
    if (!text) return '';
    const cleaned = text.replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const exact = productTypes.find(p => p.toLowerCase() === cleaned);
    if (exact) return exact;
    const contains = productTypes.find(p => cleaned.includes(p.toLowerCase()));
    if (contains) return contains;
    const words = cleaned.split(' ');
    for (const p of productTypes) {
      const pl = p.toLowerCase();
      if (words.some(w => w && pl.includes(w))) return p;
    }
    return '';
  };

  // Parse spoken dates into yyyy-mm-dd for date input
  const toDateInputValue = (spoken: string): string => {
    if (!spoken) return '';
    let s = spoken.trim().toLowerCase();
    // remove commas and ordinal suffixes
    s = s.replace(/,/g, ' ').replace(/\b(\d+)(st|nd|rd|th)\b/g, '$1').replace(/\s+/g, ' ').trim();

    // shortcuts
    const now = new Date();
    if (/\btoday\b/.test(s)) {
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
    if (/\btomorrow\b/.test(s)) {
      const t = new Date(now.getTime() + 86400000);
      const yyyy = t.getFullYear();
      const mm = String(t.getMonth() + 1).padStart(2, '0');
      const dd = String(t.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
    if (/\byesterday\b/.test(s)) {
      const y = new Date(now.getTime() - 86400000);
      const yyyy = y.getFullYear();
      const mm = String(y.getMonth() + 1).padStart(2, '0');
      const dd = String(y.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }

    // yyyy-mm-dd or yyyy/mm/dd
    const iso = s.match(/\b(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})\b/);
    if (iso) {
      const y = iso[1];
      const m = iso[2].padStart(2, '0');
      const d = iso[3].padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    // dd-mm-yyyy or dd/mm/yyyy
    const dmy = s.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})\b/);
    if (dmy) {
      const d = dmy[1].padStart(2, '0');
      const m = dmy[2].padStart(2, '0');
      const y = dmy[3];
      return `${y}-${m}-${d}`;
    }

    // Month name formats (e.g., 2 october 2024, october 2 2024)
    const months = ['january','february','march','april','may','june','july','august','september','october','november','december'];
    const monthIndex = (m: string) => months.indexOf(m);
    let m1 = s.match(/\b(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})\b/);
    if (m1) {
      const d = m1[1].padStart(2, '0');
      const m = String(monthIndex(m1[2]) + 1).padStart(2, '0');
      const y = m1[3];
      return `${y}-${m}-${d}`;
    }
    let m2 = s.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})\s+(\d{4})\b/);
    if (m2) {
      const d = m2[2].padStart(2, '0');
      const m = String(monthIndex(m2[1]) + 1).padStart(2, '0');
      const y = m2[3];
      return `${y}-${m}-${d}`;
    }

    // Fallback to Date.parse
    const parsed = Date.parse(s);
    if (!Number.isNaN(parsed)) {
      const d = new Date(parsed);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
    return '';
  };

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newBatch = DataManager.createBatch({
      product: formData.product,
      variety: formData.variety,
      quantity: parseFloat(formData.quantity),
      unit: 'kg',
      harvestDate: formData.harvestDate,
      farmLocation: formData.farmLocation,
      farmerId: 'farmer_1',
      farmerName: 'Rajesh Kumar',
      photos: formData.photos,
      voiceNotes: transcript.trim() || (voiceRecorded ? 'Voice note recorded' : '')
    });

    setBatches(DataManager.getBatchesByFarmer('farmer_1'));
    setShowCreateForm(false);
    setFormData({
      product: '',
      variety: '',
      quantity: '',
      harvestDate: '',
      farmLocation: '',
      photos: []
    });
    setVoiceRecorded(false);
    setTranscript('');
    setInterimSuffix('');
    alert(`Batch ${newBatch.id} created successfully!`);
  };

  const handleVoiceInput = () => {
    const recognition = getRecognition();
    if (!recognition) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }
    if (isListening) {
      recognition.stop();
      setIsListening(false);
      setVoiceRecorded(true);
      setActiveVoiceField('');
      // no-op
      return;
    }
    try {
      setTranscript('');
      setInterimSuffix('');
      setFieldTranscript('');
      recognition.start();
      setIsListening(true);
    } catch (err) {
      // Ignore start errors when already started
    }
  };

  // Optional: very simple parser to fill fields from spoken commands
  useEffect(() => {
    if (!transcript) return;
    const text = transcript.toLowerCase();
    const updated: any = {};
    const productMatch = text.match(/product\s+(?:is\s+)?([a-z]+)/);
    if (productMatch) updated.product = productMatch[1];
    const varietyMatch = text.match(/variety\s+(?:is\s+)?([a-z0-9\-\s]+)/);
    if (varietyMatch) updated.variety = varietyMatch[1].trim();
    const qtyMatch = text.match(/quantity\s+(?:is\s+)?(\d+(?:\.\d+)?)\s*(kg|kilograms)?/);
    if (qtyMatch) updated.quantity = qtyMatch[1];
    const dateMatch = text.match(/harvest\s+date\s+(?:is\s+)?(\d{4}-\d{2}-\d{2})/);
    if (dateMatch) updated.harvestDate = dateMatch[1];
    const locMatch = text.match(/location\s+(?:is\s+)?([a-z\s,]+)/);
    if (locMatch) updated.farmLocation = locMatch[1].trim();
    if (Object.keys(updated).length) setFormData(prev => ({ ...prev, ...updated }));
  }, [transcript]);

  

  const getStatusColor = (status: string) => {
    const colors = {
      pending_approval: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-blue-100 text-blue-800',
      with_distributor: 'bg-purple-100 text-purple-800',
      in_transit_to_retailer: 'bg-orange-100 text-orange-800',
      with_retailer: 'bg-green-100 text-green-800',
      sold_to_consumer: 'bg-gray-100 text-gray-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  // QR modal helpers
  const openQRModal = (batchId: string) => {
    const url = DataManager.generateQRUrl(batchId);
    setQrBatchId(batchId);
    setQrValue(url);
    setShowQRModal(true);
  };

  const closeQRModal = () => {
    setShowQRModal(false);
    setQrBatchId(null);
    setQrValue('');
    qrCanvasRef.current = null;
  };

  const downloadQR = () => {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${qrBatchId}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Tractor className="h-8 w-8 text-green-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">{t('farmer.title')}</h1>
            </div>
            <div className="flex items-center gap-3">
              <LanguageSwitcher />
              <button
                onClick={onBack}
                className="text-gray-500 hover:text-gray-700 font-medium"
              >
                {t('common.changeRole')}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Create New Batch Form */}
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">{t('farmer.createNewBatch')}</h2>
                <button
                  onClick={() => setShowCreateForm(!showCreateForm)}
                  className="flex items-center bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {t('farmer.newBatch')}
                </button>
              </div>
            </div>

            {showCreateForm && (
              <div className="p-6">
                <form onSubmit={handleCreateBatch} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.productType')}</label>
                    <select
                      value={formData.product}
                      onFocus={() => setActiveVoiceField('product')}
                      onChange={(e) => setFormData(prev => ({ ...prev, product: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      required
                    >
                      <option value="">Select Product</option>
                      {productTypes.map(product => (
                        <option key={product} value={product}>{t(`products.${product}`)}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.variety')}</label>
                    <input
                      type="text"
                      value={formData.variety}
                      onFocus={() => setActiveVoiceField('variety')}
                      onChange={(e) => setFormData(prev => ({ ...prev, variety: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="e.g., Roma, Basmati"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.quantity')}</label>
                    <input
                      type="number"
                      value={formData.quantity}
                      onFocus={() => setActiveVoiceField('quantity')}
                      onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder={t('farmer.quantityPlaceholder')}
                      min="1"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.harvestDate')}</label>
                    <input
                      type="date"
                      value={formData.harvestDate}
                      onFocus={() => setActiveVoiceField('harvestDate')}
                      onChange={(e) => setFormData(prev => ({ ...prev, harvestDate: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.farmLocation')}</label>
                    <input
                      type="text"
                      value={formData.farmLocation}
                      onFocus={() => setActiveVoiceField('farmLocation')}
                      onChange={(e) => setFormData(prev => ({ ...prev, farmLocation: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder={t('farmer.farmLocationPlaceholder')}
                      required
                    />
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={handleVoiceInput}
                      className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isListening
                          ? 'bg-red-100 text-red-800'
                          : (transcript || voiceRecorded)
                            ? 'bg-green-100 text-green-800'
                            : 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                      }`}
                    >
                      <Mic className="h-4 w-4 mr-2" />
                      {isListening ? t('farmer.listening') : (transcript || voiceRecorded) ? t('farmer.voiceRecorded') : t('farmer.voiceInput')}
                    </button>
                    <p className="text-xs text-gray-500 mt-1">Voice input helps low-literacy users.</p>
                    {isListening && (
                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        {(['product','variety','quantity','harvestDate','farmLocation'] as const).map(f => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setActiveVoiceField(f)}
                            className={`px-2 py-1 rounded border ${activeVoiceField === f ? 'bg-green-600 text-white border-green-600' : 'bg-white text-gray-700 border-gray-300'}`}
                          >
                            {activeVoiceField === f ? `🎤 ${f}` : f}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setActiveVoiceField('')}
                          className={`px-2 py-1 rounded border ${activeVoiceField === '' ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-700 border-gray-300'}`}
                        >
                          none
                        </button>
                      </div>
                    )}
                    {(isListening || transcript) && (
                      <div className="mt-3 p-3 border border-gray-200 rounded-lg bg-gray-50 text-sm text-gray-700">
                        <span className="font-medium mr-1">Transcript:</span>
                        <span>{transcript}</span>
                        {isListening && interimSuffix && (
                          <span className="opacity-60"> {interimSuffix}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.photosEvidence')}</label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                      <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">Upload batch photos (simulated)</p>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        id="photo-upload"
                        onChange={() => alert('Photo upload simulated')}
                      />
                      <label
                        htmlFor="photo-upload"
                        className="mt-2 inline-block bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg cursor-pointer text-sm font-medium transition-colors"
                      >
                        {t('farmer.chooseFiles')}
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-green-600 hover:bg-green-700 text-white py-3 px-4 rounded-lg font-semibold transition-colors shadow-md hover:shadow-lg"
                  >
                    {t('farmer.createBatchAndQR')}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Batch Management */}
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">{t('farmer.myBatches')}</h2>
            </div>
            <div className="p-6">
              {batches.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No batches created yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.batchId')}</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.product')}</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.quantity')}</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.status')}</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {batches.map((batch) => (
                        <tr key={batch.id} className="border-b border-gray-100">
                          <td className="py-3 px-4 font-mono text-sm">{batch.id}</td>
                          <td className="py-3 px-4">{t(`products.${batch.product}`)}</td>
                          <td className="py-3 px-4">{batch.quantity}{batch.unit}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(batch.status)}`}>
                              {t(`status.${batch.status}`)}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => openQRModal(batch.id)}
                                className="flex items-center bg-gray-800 hover:bg-gray-900 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                              >
                                <QrCode className="h-3 w-3 mr-1" />
                                {t('farmer.viewQR')}
                              </button>
                              <button
                                onClick={() => alert(`Download QR for ${batch.id}`)}
                                className="flex items-center bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                              >
                                <Download className="h-3 w-3 mr-1" />
                                Download
                              </button>
                              <button
                                onClick={() => alert(`Print QR for ${batch.id}`)}
                                className="flex items-center bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                              >
                                <Printer className="h-3 w-3 mr-1" />
                                Print
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {/* QR Modal */}
      {showQRModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Batch QR Code</h3>
            <div className="flex flex-col items-center">
              <div className="bg-white p-4 rounded-lg border">
                <QRCodeCanvas
                  value={qrValue}
                  size={220}
                  includeMargin={true}
                  level="M"
                  ref={qrCanvasRef}
                />
              </div>
              <p className="text-xs text-gray-500 mt-3 break-all">{qrValue}</p>
              <div className="flex items-center space-x-3 mt-5">
                <button
                  onClick={downloadQR}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  Download QR
                </button>
                <button
                  onClick={closeQRModal}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-md text-sm font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 