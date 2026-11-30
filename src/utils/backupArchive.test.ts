import { beforeEach, describe, expect, it, vi } from 'vitest';
const state=vi.hoisted(()=>({rows: {} as Record<string,Record<string,unknown>[]>,fail:false}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{from:(table:string)=>({select:()=>({order:()=>({range:async()=>({data:state.rows[table]||[],error:null})})}),upsert:async(rows:Record<string,unknown>[])=>{if(state.fail&&table==='wallet_documents'){state.fail=false;return {error:new Error('fail')};}const old=state.rows[table]||[];state.rows[table]=[...old.filter(r=>!rows.some(n=>(n['id']||n['user_id'])===(r['id']||r['user_id']))),...rows];return {error:null};},delete:()=>({eq:async(_:string,id:string)=>{state.rows[table]=(state.rows[table]||[]).filter(r=>r['id']!==id);return {error:null};}})}),storage:{from:()=>({remove:async()=>({error:null})})}}}));
vi.mock('@/hooks/use-space',()=>({currentSpaceOwnerId:async()=> '11111111-1111-4111-8111-111111111111'}));
vi.mock('@/lib/storage',()=>({uploadMedia:vi.fn(),fileToBase64:vi.fn()}));
vi.mock('./walletPhotoCache',()=>({readWalletPhoto:vi.fn()}));
import { restoreArchive, validateArchive, type BackupArchive } from './backupArchive';
const owner='11111111-1111-4111-8111-111111111111', id='22222222-2222-4222-8222-222222222222', extra='33333333-3333-4333-8333-333333333333';
const archive=():BackupArchive=>({format:'fb-backup',version:1,createdAt:'2026-11-21T00:00:00Z',tables:{expenses:[{id,user_id:owner,title:'restored',amount:60}]},media:{}});
beforeEach(()=>{state.rows={expenses:[{id,user_id:owner,title:'original',amount:10},{id:extra,user_id:owner,title:'keep',amount:20}]};state.fail=false;});
describe('safe backup restore',()=>{
 it('merge updates matching records and preserves other records',async()=>{await restoreArchive(archive(),'merge');expect(state.rows['expenses']).toHaveLength(2);expect(state.rows['expenses']?.find(r=>r['id']===id)?.['amount']).toBe(60);expect(state.rows['expenses']?.find(r=>r['id']===extra)?.['title']).toBe('keep');});
 it('replace removes absent records only in included tables',async()=>{state.rows['notebook_notes']=[{id:extra,user_id:owner,title:'keep notebook'}];await restoreArchive(archive(),'replace');expect(state.rows['expenses']).toHaveLength(1);expect(state.rows['notebook_notes']).toHaveLength(1);});
 it('a later failed write restores previously modified records',async()=>{state.fail=true;const a=archive();a.tables.wallet_documents=[{id:extra,user_id:owner,title:'card'}];await expect(restoreArchive(a,'merge')).rejects.toThrow('fail');expect(state.rows['expenses']?.find(r=>r['id']===id)?.['amount']).toBe(10);expect(state.rows['expenses']).toHaveLength(2);});
 it('rejects permissions/membership tables and foreign fields before writes',()=>{expect(()=>validateArchive({...archive(),tables:{household_members:[]}})).toThrow();const a=archive();a.tables.expenses=[{id,user_id:owner,is_admin:true}];expect(()=>validateArchive(a)).toThrow('Invalid record');});
 it('rejects missing private media and duplicate identifiers',()=>{const a=archive();a.tables.expenses=[{id,user_id:owner,receipt_path:'missing'}];expect(()=>validateArchive(a)).toThrow('Missing media');a.tables.expenses=[{id,user_id:owner},{id,user_id:owner}];expect(()=>validateArchive(a)).toThrow('Invalid record ID');});
});
