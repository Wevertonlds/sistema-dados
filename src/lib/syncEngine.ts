import { supabase } from './supabase';
import { toast } from 'sonner';

export type SyncActionType =
    | 'CREATE'
    | 'UPDATE'
    | 'DELETE'
    | 'UPSERT';

export interface SyncAction {
    id: string;
    table: string;
    type: SyncActionType;
    payload: any;
    timestamp: number;
    retryCount: number;
}

const STORAGE_KEY = 'offline_sync_queue';

export class SyncEngine {
    private queue: SyncAction[] = [];
    private isProcessing = false;
    private isOnline = navigator.onLine;

    constructor() {
        this.loadQueue();
        this.setupListeners();
        this.processQueue(); // Try processing on startup if online
    }

    private loadQueue() {
        const stored = localStorage.getItem(STORAGE_KEY);
        this.queue = stored ? JSON.parse(stored) : [];
    }

    private saveQueue() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.queue));
    }
    
    public clearQueue() {
        this.queue = [];
        this.saveQueue();
        console.log("[SyncEngine] Queue cleared manually.");
        toast.info("Fila de sincronização limpa.");
    }

    private setupListeners() {
        window.addEventListener('online', () => {
            this.isOnline = true;
            toast.info("Conexão restaurada", { description: "Sincronizando dados pendentes..." });
            this.processQueue();
        });

        window.addEventListener('offline', () => {
            this.isOnline = false;
            toast.warning("Você está offline", { description: "As alterações serão salvas localmente e sincronizadas depois." });
        });
    }

    public async addToQueue(table: string, type: SyncActionType, payload: any) {
        const action: SyncAction = {
            id: Math.random().toString(36).substring(2, 9),
            table,
            type,
            payload,
            timestamp: Date.now(),
            retryCount: 0
        };

        console.log(`[SyncEngine] Adding to queue: ${type} ${table}`, action);

        // Optimistic UI update support could go here (returning a promise that resolves immediately)
        // But for now we just queue it.

        // If online, try to send immediately
        if (this.isOnline) {
            try {
                await this.performAction(action);
                return; // Success, don't queue
            } catch (error) {
                console.error("Online sync failed, adding to queue", error);
            }
        }

        this.queue.push(action);
        this.saveQueue();
    }

    private async performAction(action: SyncAction) {
        let query: any = supabase.from(action.table);

        switch (action.type) {
            case 'CREATE':
                query = query.insert(action.payload);
                break;
            case 'UPDATE':
                // Assuming payload has an 'id' or we need to specify match criteria
                // For simplicity allow payload to be { id: '...', ...data }
                const { id, ...data } = action.payload;
                if (!id) throw new Error("Update requires ID");
                query = query.update(data).eq('id', id);
                break;
            case 'UPSERT':
                query = query.upsert(action.payload);
                break;
            case 'DELETE':
                if (!action.payload.id) throw new Error("Delete requires ID");
                query = query.delete().eq('id', action.payload.id);
                break;
        }

        const { error } = await query;
        if (error) throw error;
    }

    public async processQueue() {
        if (this.isProcessing || this.queue.length === 0 || !this.isOnline) return;

        this.isProcessing = true;
        console.log(`[SyncEngine] Processing ${this.queue.length} items...`);

        const newQueue: SyncAction[] = [];

        for (const action of this.queue) {
            try {
                await this.performAction(action);
                console.log(`[SyncEngine] Synced ${action.id}`);
            } catch (error) {
                console.error(`[SyncEngine] Failed to sync ${action.id}`, error);
                action.retryCount++;
                // If it fails too many times, maybe alert user or keep in queue?
                // For now, keep in queue
                newQueue.push(action);
            }
        }

        this.queue = newQueue;
        this.saveQueue();
        this.isProcessing = false;

        if (this.queue.length === 0) {
            toast.success("Todos os dados sincronizados!");
        }
    }
}

export const syncEngine = new SyncEngine();