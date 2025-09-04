export interface Batch {
  id: string;
  product: string;
  variety: string;
  quantity: number;
  unit: string;
  harvestDate: string;
  farmLocation: string;
  farmerId: string;
  farmerName: string;
  status: BatchStatus;
  createdAt: string;
  photos: string[];
  voiceNotes: string;
  timeline: TimelineEvent[];
  qualityRating?: number;
  comments?: string;
  distributorId?: string;
  retailerId?: string;
}

export type BatchStatus = 
  | 'pending_approval' 
  | 'approved' 
  | 'with_distributor' 
  | 'in_transit_to_retailer' 
  | 'with_retailer' 
  | 'sold_to_consumer';

export interface TimelineEvent {
  id: string;
  batchId: string;
  stakeholder: 'farmer' | 'distributor' | 'retailer';
  stakeholderName: string;
  action: string;
  location: string;
  timestamp: string;
  verified: boolean;
  status: BatchStatus;
}

export interface User {
  id: string;
  name: string;
  role: 'farmer' | 'distributor' | 'retailer';
  location: string;
}

export type UserRole = 'farmer' | 'distributor' | 'retailer' | 'consumer' | 'admin';