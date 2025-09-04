import React, { useState, useEffect } from 'react';
import { Tractor, Plus, QrCode, Download, Printer, Mic, Upload } from 'lucide-react';
import { Batch } from '../../types';
import { DataManager } from '../../utils/dataManager';
import { productTypes } from '../../data/mockData';

interface FarmerDashboardProps {
  onBack: () => void;
}

export function FarmerDashboard({ onBack }: FarmerDashboardProps) {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [voiceRecorded, setVoiceRecorded] = useState(false);
  const [formData, setFormData] = useState({
    product: '',
    variety: '',
    quantity: '',
    harvestDate: '',
    farmLocation: '',
    photos: [] as string[]
  });

  useEffect(() => {
    DataManager.initializeData();
    setBatches(DataManager.getBatchesByFarmer('farmer_1'));
  }, []);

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
      voiceNotes: voiceRecorded ? 'Voice note recorded' : ''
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
    alert(`Batch ${newBatch.id} created successfully!`);
  };

  const handleVoiceInput = () => {
    setVoiceRecorded(true);
    setTimeout(() => {
      alert('Voice input recorded successfully!');
    }, 1000);
  };

  const generateQR = (batchId: string) => {
    const qrUrl = DataManager.generateQRUrl(batchId);
    alert(`QR Code generated for batch ${batchId}\nURL: ${qrUrl}`);
  };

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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Tractor className="h-8 w-8 text-green-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">Farmer Dashboard</h1>
            </div>
            <button
              onClick={onBack}
              className="text-gray-500 hover:text-gray-700 font-medium"
            >
              Change Role
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Create New Batch Form */}
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Create New Batch</h2>
                <button
                  onClick={() => setShowCreateForm(!showCreateForm)}
                  className="flex items-center bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Batch
                </button>
              </div>
            </div>

            {showCreateForm && (
              <div className="p-6">
                <form onSubmit={handleCreateBatch} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Product Type</label>
                    <select
                      value={formData.product}
                      onChange={(e) => setFormData(prev => ({ ...prev, product: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      required
                    >
                      <option value="">Select Product</option>
                      {productTypes.map(product => (
                        <option key={product} value={product}>{product}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Variety</label>
                    <input
                      type="text"
                      value={formData.variety}
                      onChange={(e) => setFormData(prev => ({ ...prev, variety: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="e.g., Roma, Basmati"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Quantity (kg)</label>
                    <input
                      type="number"
                      value={formData.quantity}
                      onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="0"
                      min="1"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Harvest Date</label>
                    <input
                      type="date"
                      value={formData.harvestDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, harvestDate: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Farm Location</label>
                    <input
                      type="text"
                      value={formData.farmLocation}
                      onChange={(e) => setFormData(prev => ({ ...prev, farmLocation: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Village, District"
                      required
                    />
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={handleVoiceInput}
                      className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        voiceRecorded 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                      }`}
                    >
                      <Mic className="h-4 w-4 mr-2" />
                      {voiceRecorded ? 'Voice Recorded' : 'Voice Input'}
                    </button>
                    <p className="text-xs text-gray-500 mt-1">Voice input helps low-literacy users.</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Photos / Evidence</label>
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
                        Choose Files
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-green-600 hover:bg-green-700 text-white py-3 px-4 rounded-lg font-semibold transition-colors shadow-md hover:shadow-lg"
                  >
                    Create Batch and QR
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Batch Management */}
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">My Batches</h2>
            </div>
            <div className="p-6">
              {batches.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No batches created yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-medium text-gray-700">Batch ID</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">Product</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">Quantity</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {batches.map((batch) => (
                        <tr key={batch.id} className="border-b border-gray-100">
                          <td className="py-3 px-4 font-mono text-sm">{batch.id}</td>
                          <td className="py-3 px-4">{batch.product}</td>
                          <td className="py-3 px-4">{batch.quantity}{batch.unit}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(batch.status)}`}>
                              {batch.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => generateQR(batch.id)}
                                className="flex items-center bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                              >
                                <QrCode className="h-3 w-3 mr-1" />
                                QR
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
    </div>
  );
}