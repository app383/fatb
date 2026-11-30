// Optional browser OAuth: the public client ID is configuration, never a private API key.
export const driveClientId = (): string => String(import.meta.env['VITE_GOOGLE_DRIVE_CLIENT_ID'] || '');
type GoogleWindow = Window & { google?: { accounts: { oauth2: { initTokenClient(config: { client_id:string;scope:string;callback:(response:{access_token?:string;error?:string})=>void;error_callback:()=>void }): { requestAccessToken():void } } } } };
export async function driveToken(): Promise<string> {
  if(typeof window==='undefined' || !driveClientId())throw new Error('Google Drive OAuth is not configured');
  if(!(window as GoogleWindow).google)await new Promise<void>((resolve,reject)=>{const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.onload=()=>resolve();script.onerror=()=>reject(new Error('Google Drive connection unavailable'));document.head.appendChild(script);});
  const oauth=(window as GoogleWindow).google?.accounts.oauth2;if(!oauth)throw new Error('Google Drive unavailable');
  return new Promise((resolve,reject)=>{oauth.initTokenClient({client_id:driveClientId(),scope:'https://www.googleapis.com/auth/drive.file',callback:r=>r.access_token?resolve(r.access_token):reject(new Error(r.error||'Google Drive denied')),error_callback:()=>reject(new Error('Google Drive cancelled'))}).requestAccessToken();});
}
export async function saveDrive(file: File, token: string): Promise<void> {
  const form=new FormData();form.append('metadata',new Blob([JSON.stringify({name:file.name,mimeType:'application/json'})],{type:'application/json'}));form.append('file',file);
  const res=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',{method:'POST',headers:{Authorization:`Bearer ${token}`},body:form});if(!res.ok)throw new Error('Google Drive upload failed');
}
export async function listDrive(token: string): Promise<{id:string;name:string}[]> {
  const q=encodeURIComponent("trashed = false and name contains 'F&B-Maman-Bebe-Backup-'");const res=await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&orderBy=createdTime%20desc&pageSize=100`,{headers:{Authorization:`Bearer ${token}`}});if(!res.ok)throw new Error('Google Drive list failed');const data=await res.json() as {files?:{id:string;name:string}[]};return data.files||[];
}
export async function readDrive(id: string, token: string): Promise<string> {
  const res=await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media`,{headers:{Authorization:`Bearer ${token}`}});if(!res.ok)throw new Error('Google Drive download failed');return res.text();
}
