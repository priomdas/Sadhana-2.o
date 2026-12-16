let database;
function connect() {
  if (!database) database = new Promise((resolve, reject) => {
    const request = indexedDB.open('sadhana-v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('workspaces');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { database = null; reject(request.error); };
  });
  return database;
}
export async function readWorkspace(key) {
  const db = await connect();
  return new Promise((resolve,reject)=>{
    const request=db.transaction('workspaces').objectStore('workspaces').get(key);
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
export async function writeWorkspace(key,value) {
  const db = await connect();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('workspaces','readwrite');
    tx.objectStore('workspaces').put(value,key);
    tx.oncomplete=resolve;
    tx.onerror=()=>reject(tx.error);
    tx.onabort=()=>reject(tx.error);
  });
}
export async function removeWorkspace(key) {
  const db=await connect();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('workspaces','readwrite');
    tx.objectStore('workspaces').delete(key);
    tx.oncomplete=resolve;
    tx.onerror=()=>reject(tx.error);
  });
}
