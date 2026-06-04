// Servico de Banco de Dados Local (IndexedDB) para Resiliencia Offline do Totem
const DB_NAME = 'almoxarifado_offline_db';
const DB_VERSION = 2;

class OfflineDB {
  constructor() {
    this.db = null;
  }

  async init() {
    if (this.db) return this.db;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // Loja para armazenar os produtos em cache local
        if (!db.objectStoreNames.contains('produtos')) {
          db.createObjectStore('produtos', { keyPath: 'id' });
        }
        
        // Loja para armazenar os usuarios autorizados para login rapido
        if (!db.objectStoreNames.contains('usuarios')) {
          db.createObjectStore('usuarios', { keyPath: 'id' });
        }

        // Loja para armazenar a fila de transacoes offline
        if (!db.objectStoreNames.contains('movimentacoes_pendentes')) {
          db.createObjectStore('movimentacoes_pendentes', { keyPath: 'local_id', autoIncrement: true });
        }

        // Loja para armazenar a fila de logs de acesso offline
        if (!db.objectStoreNames.contains('acessos_pendentes')) {
          db.createObjectStore('acessos_pendentes', { keyPath: 'local_id', autoIncrement: true });
        }
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error('Erro ao abrir o IndexedDB:', event.target.error);
        reject(event.target.error);
      };
    });
  }

  // --- PRODUTOS ---
  async setProducts(products) {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['produtos'], 'readwrite');
      const store = transaction.objectStore('produtos');
      
      // Limpa os antigos e grava os novos
      store.clear();
      products.forEach(product => store.put(product));

      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async getProducts() {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['produtos'], 'readonly');
      const store = transaction.objectStore('produtos');
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // --- USUARIOS ---
  async setUsers(users) {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['usuarios'], 'readwrite');
      const store = transaction.objectStore('usuarios');
      
      store.clear();
      users.forEach(user => store.put(user));

      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async getUsers() {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['usuarios'], 'readonly');
      const store = transaction.objectStore('usuarios');
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // --- FILA DE MOVIMENTACOES PENDENTES ---
  async queuePendingTransaction(transactionData) {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['movimentacoes_pendentes'], 'readwrite');
      const store = transaction.objectStore('movimentacoes_pendentes');
      
      // Adiciona o timestamp local da transacao offline
      const dataToSave = {
        ...transactionData,
        queued_at: new Date().toISOString()
      };
      
      const request = store.add(dataToSave);

      request.onsuccess = () => resolve(request.result); // retorna o local_id gerado
      request.onerror = () => reject(request.error);
    });
  }

  async getPendingTransactions() {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['movimentacoes_pendentes'], 'readonly');
      const store = transaction.objectStore('movimentacoes_pendentes');
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async removePendingTransaction(local_id) {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['movimentacoes_pendentes'], 'readwrite');
      const store = transaction.objectStore('movimentacoes_pendentes');
      const request = store.delete(local_id);

      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  }

  // --- FILA DE ACESSOS PENDENTES ---
  async queuePendingAccess(accessData) {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['acessos_pendentes'], 'readwrite');
      const store = transaction.objectStore('acessos_pendentes');
      
      const dataToSave = {
        ...accessData,
        created_at: accessData.created_at || new Date().toISOString()
      };
      
      const request = store.add(dataToSave);

      request.onsuccess = () => resolve(request.result); // retorna o local_id gerado
      request.onerror = () => reject(request.error);
    });
  }

  async getPendingAccesses() {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['acessos_pendentes'], 'readonly');
      const store = transaction.objectStore('acessos_pendentes');
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async removePendingAccess(local_id) {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['acessos_pendentes'], 'readwrite');
      const store = transaction.objectStore('acessos_pendentes');
      const request = store.delete(local_id);

      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  }
}

export const offlineDB = new OfflineDB();
export default offlineDB;
