/**
 * 🔑 SERVICE OFFLINE-FIRST POUR SONGRA
 * Permet de fonctionner sans connexion Internet forte
 * Synchronisation automatique quand la connexion revient
 */

const DB_NAME = 'SongraOfflineDB';
const DB_VERSION = 1;
const STORES = {
  tickets: 'tickets',
  messages: 'messages',
  pendingActions: 'pendingActions',
  knowledgeBase: 'knowledgeBase',
  userProfile: 'userProfile',
  photos: 'photos'
};

class OfflineService {
  constructor() {
    this.db = null;
    this.isOnline = navigator.onLine;
    this.syncInProgress = false;
    this.initDB();
    this.setupNetworkListeners();
  }

  /**
   * Initialiser IndexedDB
   */
  async initDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Store pour tickets locaux
        if (!db.objectStoreNames.contains(STORES.tickets)) {
          const ticketStore = db.createObjectStore(STORES.tickets, { keyPath: 'id', autoIncrement: true });
          ticketStore.createIndex('localId', 'localId', { unique: true });
          ticketStore.createIndex('synced', 'synced', { unique: false });
          ticketStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Store pour messages
        if (!db.objectStoreNames.contains(STORES.messages)) {
          const messageStore = db.createObjectStore(STORES.messages, { keyPath: 'id', autoIncrement: true });
          messageStore.createIndex('ticketId', 'ticketId', { unique: false });
          messageStore.createIndex('synced', 'synced', { unique: false });
        }

        // Store pour actions en attente (envoi différé)
        if (!db.objectStoreNames.contains(STORES.pendingActions)) {
          const actionStore = db.createObjectStore(STORES.pendingActions, { keyPath: 'id', autoIncrement: true });
          actionStore.createIndex('type', 'type', { unique: false });
          actionStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Store pour base de connaissances (RAG local)
        if (!db.objectStoreNames.contains(STORES.knowledgeBase)) {
          const knowledgeStore = db.createObjectStore(STORES.knowledgeBase, { keyPath: 'id' });
          knowledgeStore.createIndex('domain', 'domain', { unique: false });
          knowledgeStore.createIndex('keywords', 'keywords', { unique: false, multiEntry: true });
        }

        // Store pour profil utilisateur
        if (!db.objectStoreNames.contains(STORES.userProfile)) {
          db.createObjectStore(STORES.userProfile, { keyPath: 'phoneNumber' });
        }

        // Store pour photos (base64)
        if (!db.objectStoreNames.contains(STORES.photos)) {
          const photoStore = db.createObjectStore(STORES.photos, { keyPath: 'id', autoIncrement: true });
          photoStore.createIndex('localId', 'localId', { unique: true });
          photoStore.createIndex('uploaded', 'uploaded', { unique: false });
        }
      };
    });
  }

  /**
   * Écouter les changements de connexion
   */
  setupNetworkListeners() {
    window.addEventListener('online', () => {
      console.log('🟢 Connexion rétablie');
      this.isOnline = true;
      this.triggerSync();
    });

    window.addEventListener('offline', () => {
      console.log('🔴 Connexion perdue - Mode offline activé');
      this.isOnline = false;
    });
  }

  /**
   * Vérifier l'état de la connexion
   */
  checkConnection() {
    return this.isOnline;
  }

  /**
   * Sauvegarder un ticket localement
   */
  async saveTicketLocally(ticketData) {
    if (!this.db) await this.initDB();

    const transaction = this.db.transaction([STORES.tickets], 'readwrite');
    const store = transaction.objectStore(STORES.tickets);

    const localTicket = {
      ...ticketData,
      localId: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      synced: false,
      timestamp: Date.now()
    };

    return new Promise((resolve, reject) => {
      const request = store.add(localTicket);
      request.onsuccess = () => resolve(localTicket);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Récupérer tous les tickets non synchronisés
   */
  async getUnsyncedTickets() {
    if (!this.db) await this.initDB();

    const transaction = this.db.transaction([STORES.tickets], 'readonly');
    const store = transaction.objectStore(STORES.tickets);
    const index = store.index('synced');

    return new Promise((resolve, reject) => {
      const request = index.getAll(false);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Sauvegarder une photo localement (base64)
   */
  async savePhotoLocally(photoBlob, localId) {
    if (!this.db) await this.initDB();

    const transaction = this.db.transaction([STORES.photos], 'readwrite');
    const store = transaction.objectStore(STORES.photos);

    // Convertir en base64 pour stockage
    const base64 = await this.blobToBase64(photoBlob);

    const photoData = {
      localId,
      data: base64,
      uploaded: false,
      timestamp: Date.now()
    };

    return new Promise((resolve, reject) => {
      const request = store.add(photoData);
      request.onsuccess = () => resolve(photoData);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Convertir Blob en Base64
   */
  blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  /**
   * Sauvegarder une action en attente (pour sync ultérieure)
   */
  async savePendingAction(actionType, actionData) {
    if (!this.db) await this.initDB();

    const transaction = this.db.transaction([STORES.pendingActions], 'readwrite');
    const store = transaction.objectStore(STORES.pendingActions);

    const pendingAction = {
      type: actionType,
      data: actionData,
      timestamp: Date.now(),
      retryCount: 0
    };

    return new Promise((resolve, reject) => {
      const request = store.add(pendingAction);
      request.onsuccess = () => resolve(pendingAction);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Déclencher la synchronisation
   */
  async triggerSync() {
    if (!this.isOnline || this.syncInProgress) return;

    this.syncInProgress = true;
    console.log('🔄 Synchronisation en cours...');

    try {
      // 1. Synchroniser les tickets
      const unsyncedTickets = await this.getUnsyncedTickets();
      console.log(`📤 ${unsyncedTickets.length} ticket(s) à synchroniser`);

      for (const ticket of unsyncedTickets) {
        await this.syncTicket(ticket);
      }

      // 2. Synchroniser les actions en attente
      await this.syncPendingActions();

      console.log('✅ Synchronisation terminée');
    } catch (error) {
      console.error('❌ Erreur de synchronisation:', error);
    } finally {
      this.syncInProgress = false;
    }
  }

  /**
   * Synchroniser un ticket spécifique
   */
  async syncTicket(localTicket) {
    // À implémenter : appel API pour créer le ticket sur le serveur
    // Pour l'instant, simulation
    console.log('Sync ticket:', localTicket.localId);
    
    // Marquer comme synchronisé
    await this.markTicketAsSynced(localTicket.localId);
  }

  /**
   * Marquer un ticket comme synchronisé
   */
  async markTicketAsSynced(localId) {
    if (!this.db) await this.initDB();

    const transaction = this.db.transaction([STORES.tickets], 'readwrite');
    const store = transaction.objectStore(STORES.tickets);
    const index = store.index('localId');

    return new Promise((resolve, reject) => {
      const getRequest = index.get(localId);
      
      getRequest.onsuccess = () => {
        const ticket = getRequest.result;
        if (ticket) {
          ticket.synced = true;
          const updateRequest = store.put(ticket);
          updateRequest.onsuccess = () => resolve();
          updateRequest.onerror = () => reject(updateRequest.error);
        } else {
          resolve();
        }
      };
      
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  /**
   * Synchroniser les actions en attente
   */
  async syncPendingActions() {
    if (!this.db) await this.initDB();

    const transaction = this.db.transaction([STORES.pendingActions], 'readonly');
    const store = transaction.objectStore(STORES.pendingActions);

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      
      request.onsuccess = async () => {
        const actions = request.result;
        console.log(`📤 ${actions.length} action(s) en attente`);

        for (const action of actions) {
          try {
            await this.executePendingAction(action);
            await this.removePendingAction(action.id);
          } catch (error) {
            console.error('Erreur action:', error);
          }
        }
        
        resolve();
      };
      
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Exécuter une action en attente
   */
  async executePendingAction(action) {
    console.log('Exécution action:', action.type);
    // À implémenter selon le type d'action
  }

  /**
   * Supprimer une action en attente
   */
  async removePendingAction(actionId) {
    if (!this.db) await this.initDB();

    const transaction = this.db.transaction([STORES.pendingActions], 'readwrite');
    const store = transaction.objectStore(STORES.pendingActions);

    return new Promise((resolve, reject) => {
      const request = store.delete(actionId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Sauvegarder la base de connaissances localement (pour RAG offline)
   */
  async cacheKnowledgeBase(knowledgeItems) {
    if (!this.db) await this.initDB();

    const transaction = this.db.transaction([STORES.knowledgeBase], 'readwrite');
    const store = transaction.objectStore(STORES.knowledgeBase);

    for (const item of knowledgeItems) {
      store.put(item);
    }

    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  /**
   * Rechercher dans la base de connaissances locale
   */
  async searchKnowledgeLocally(keywords, domain = null) {
    if (!this.db) await this.initDB();

    const transaction = this.db.transaction([STORES.knowledgeBase], 'readonly');
    const store = transaction.objectStore(STORES.knowledgeBase);

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      
      request.onsuccess = () => {
        let results = request.result;

        // Filtrer par domaine si spécifié
        if (domain) {
          results = results.filter(item => item.domain === domain);
        }

        // Filtrer par mots-clés (recherche simple)
        if (keywords && keywords.length > 0) {
          const lowerKeywords = keywords.map(k => k.toLowerCase());
          results = results.filter(item => {
            const itemText = `${item.title} ${item.question} ${item.answer}`.toLowerCase();
            return lowerKeywords.some(keyword => itemText.includes(keyword));
          });
        }

        resolve(results);
      };
      
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Sauvegarder le profil utilisateur localement
   */
  async saveUserProfile(profile) {
    if (!this.db) await this.initDB();

    const transaction = this.db.transaction([STORES.userProfile], 'readwrite');
    const store = transaction.objectStore(STORES.userProfile);

    return new Promise((resolve, reject) => {
      const request = store.put(profile);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Récupérer le profil utilisateur local
   */
  async getUserProfile(phoneNumber) {
    if (!this.db) await this.initDB();

    const transaction = this.db.transaction([STORES.userProfile], 'readonly');
    const store = transaction.objectStore(STORES.userProfile);

    return new Promise((resolve, reject) => {
      const request = store.get(phoneNumber);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
}

// Export singleton
export const offlineService = new OfflineService();
export default offlineService;
