import { Batch, User, TimelineEvent, BatchStatus } from '../types';
import { mockBatches, mockUsers } from '../data/mockData';

const STORAGE_KEYS = {
  BATCHES: 'agri_batches',
  USERS: 'agri_users',
  BATCH_COUNTER: 'agri_batch_counter'
};

export class DataManager {
  static initializeData(): void {
    if (!localStorage.getItem(STORAGE_KEYS.BATCHES)) {
      localStorage.setItem(STORAGE_KEYS.BATCHES, JSON.stringify(mockBatches));
    }
    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(mockUsers));
    }
    if (!localStorage.getItem(STORAGE_KEYS.BATCH_COUNTER)) {
      localStorage.setItem(STORAGE_KEYS.BATCH_COUNTER, '1004');
    }
  }

  static getAllBatches(): Batch[] {
    const batches = localStorage.getItem(STORAGE_KEYS.BATCHES);
    return batches ? JSON.parse(batches) : [];
  }

  static getBatchById(id: string): Batch | null {
    const batches = this.getAllBatches();
    return batches.find(batch => batch.id === id) || null;
  }

  static createBatch(batchData: Omit<Batch, 'id' | 'createdAt' | 'timeline' | 'status'>): Batch {
    const counter = parseInt(localStorage.getItem(STORAGE_KEYS.BATCH_COUNTER) || '1004');
    const newCounter = counter + 1;
    localStorage.setItem(STORAGE_KEYS.BATCH_COUNTER, newCounter.toString());

    const newBatch: Batch = {
      ...batchData,
      id: `b-${newCounter}`,
      status: 'pending_approval',
      createdAt: new Date().toISOString(),
      timeline: [
        {
          id: `timeline_${Date.now()}`,
          batchId: `b-${newCounter}`,
          stakeholder: 'farmer',
          stakeholderName: batchData.farmerName,
          action: 'created',
          location: batchData.farmLocation,
          timestamp: new Date().toISOString(),
          verified: true,
          status: 'pending_approval'
        }
      ]
    };

    const batches = this.getAllBatches();
    batches.push(newBatch);
    localStorage.setItem(STORAGE_KEYS.BATCHES, JSON.stringify(batches));

    return newBatch;
  }

  static updateBatchStatus(batchId: string, newStatus: BatchStatus, stakeholderName: string, location: string, action: string): void {
    const batches = this.getAllBatches();
    const batchIndex = batches.findIndex(batch => batch.id === batchId);

    if (batchIndex !== -1) {
      batches[batchIndex].status = newStatus;
      
      const timelineEvent: TimelineEvent = {
        id: `timeline_${Date.now()}`,
        batchId,
        stakeholder: newStatus.includes('distributor') ? 'distributor' : 'retailer',
        stakeholderName,
        action,
        location,
        timestamp: new Date().toISOString(),
        verified: true,
        status: newStatus
      };

      batches[batchIndex].timeline.push(timelineEvent);
      localStorage.setItem(STORAGE_KEYS.BATCHES, JSON.stringify(batches));
    }
  }

  static approveBatch(batchId: string, qualityRating: number, comments: string): void {
    const batches = this.getAllBatches();
    const batchIndex = batches.findIndex(batch => batch.id === batchId);

    if (batchIndex !== -1) {
      batches[batchIndex].status = 'approved';
      batches[batchIndex].qualityRating = qualityRating;
      batches[batchIndex].comments = comments;
      batches[batchIndex].distributorId = 'distributor_1';

      const timelineEvent: TimelineEvent = {
        id: `timeline_${Date.now()}`,
        batchId,
        stakeholder: 'distributor',
        stakeholderName: 'Logistics X',
        action: 'approved',
        location: 'Depot D-3',
        timestamp: new Date().toISOString(),
        verified: true,
        status: 'approved'
      };

      batches[batchIndex].timeline.push(timelineEvent);
      localStorage.setItem(STORAGE_KEYS.BATCHES, JSON.stringify(batches));
    }
  }

  static getBatchesByStatus(status: BatchStatus): Batch[] {
    return this.getAllBatches().filter(batch => batch.status === status);
  }

  static getBatchesByFarmer(farmerId: string): Batch[] {
    return this.getAllBatches().filter(batch => batch.farmerId === farmerId);
  }

  static getUsers(): User[] {
    const users = localStorage.getItem(STORAGE_KEYS.USERS);
    return users ? JSON.parse(users) : [];
  }

  static generateQRUrl(batchId: string): string {
    return `${window.location.origin}/consumer?batch=${batchId}`;
  }
}