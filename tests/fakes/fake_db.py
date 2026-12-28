# 가짜 Supabase 서버: 시험할 때 실제 DB 대신 메모리에 표를 두고, 권한(RLS)·실시간 알림·저장소를 흉내 내요.
import json,uuid
class DB:
    def __init__(s): s.ver=0;s.changes=[];s.files={};s.t={'trips':[],'trip_stops':[],'trip_members':[],'events':[],'event_categories':[],'expenses':[],'expense_splits':[],'packing_items':[],'journal_entries':[],'trip_photos':[],'trip_messages':[],'trash':[]}; s.log=[]
    # ---------- 휴지통 (supabase/migrations/..._trash.sql 흉내) ----------
    def can_edit(s,trip,uid): return any(m['trip_id']==trip and m.get('user_id')==uid and m.get('role') in ('owner','editor') for m in s.t['trip_members'])
    def trash_put(s,kind,row,uid):
        import datetime
        tid=row['id'] if kind=='trip' else row['trip_id']
        tr=[x for x in s.t['trips'] if x['id']==tid]
        if kind=='trip':
            exp=[e['id'] for e in s.t['expenses'] if e['trip_id']==tid]
            pl={'trip':dict(row),'splits':[dict(z) for z in s.t['expense_splits'] if z['expense_id'] in exp]}
            for k,tb in [('stops','trip_stops'),('members','trip_members'),('categories','event_categories'),('events','events'),('expenses','expenses'),('packing','packing_items'),('journal','journal_entries'),('photos','trip_photos'),('messages','trip_messages')]:
                pl[k]=[dict(y) for y in s.t[tb] if y['trip_id']==tid]
            title=row.get('title','')
        else:
            pl={'row':dict(row)}
            if kind=='expense': pl['splits']=[dict(z) for z in s.t['expense_splits'] if z['expense_id']==row['id']]
            title=(row.get('body') or row.get('day') or '')[:60] if kind=='journal' else row.get('title','')
        s.t['trash'].append({'id':str(uuid.uuid4()),'kind':kind,'item_id':row['id'],'trip_id':tid,'trip_title':tr[0]['title'] if tr else '',
            'title':title,'owner_id':tr[0]['owner_id'] if tr else None,'payload':pl,'deleted_by':uid,
            'deleted_at':datetime.datetime.now(datetime.timezone.utc).isoformat()})
    def trash_can(s,r,uid): return r['owner_id']==uid if r['kind']=='trip' else s.can_edit(r['trip_id'],uid)
    def trash_restore(s,r,uid):
        p=r['payload']
        if r['kind']=='trip':
            s.t['trips'].append(dict(p['trip']))
            for k,tb in [('stops','trip_stops'),('members','trip_members'),('categories','event_categories'),('events','events'),('expenses','expenses'),('splits','expense_splits'),('packing','packing_items'),('journal','journal_entries'),('photos','trip_photos'),('messages','trip_messages')]:
                s.t[tb]+= [dict(y) for y in p.get(k,[])]
        else:
            tb={'event':'events','expense':'expenses','journal':'journal_entries'}[r['kind']]
            if not any(x['id']==r['item_id'] for x in s.t[tb]): s.t[tb].append(dict(p['row']))
            if r['kind']=='expense':
                mem={m['id'] for m in s.t['trip_members']}
                s.t['expense_splits']+=[dict(z) for z in p.get('splits',[]) if z['member_id'] in mem]
            if r['kind']=='event':
                for x in [x for x in s.t['trash'] if x['kind']=='expense' and x['trip_id']==r['trip_id'] and x['payload']['row'].get('source')=='ev:'+r['item_id']]:
                    s.trash_restore(x,uid); s.t['trash'].remove(x)
        s.ver+=1; s.changes.append([s.ver,'trips',r['trip_id'],'UPDATE'])
    def can_view(s,trip,uid): return any(m['trip_id']==trip and m.get('user_id')==uid for m in s.t['trip_members'])
    def public_trip(s,tok):
        t=[x for x in s.t['trips'] if tok and x.get('public_token')==tok]
        if not t: return json.dumps({'data':None,'error':None})
        t=t[0];tid=t['id']
        rows=lambda T:[x for x in s.t[T] if x['trip_id']==tid]
        out={'title':t['title'],'start':t['start_date'],'end':t['end_date'],'status':t.get('status','plan'),'rating':t.get('rating') or 0,'memo':t.get('memo',''),'owner':'주인',
             'cover':(tid+'/'+t['cover_path']) if t.get('cover_path') else None,
             'stops':[{'co':x['country_code'],'c':x['city'],'from':x['date_from'],'to':x['date_to']} for x in sorted(rows('trip_stops'),key=lambda x:x['position'])],
             'cats':[{'k':x['key'],'n':x['name'],'c':x['color']} for x in rows('event_categories')],
             'events':[{'d':x['day'],'s':x['start_time'][:5],'e':x['end_time'][:5],'x':x['title'],'cat':x.get('category','see'),'loc':x.get('location','')} for x in sorted(rows('events'),key=lambda x:(x['day'],x['start_time']))],
             'journal':[{'d':x['day'],'tm':(x.get('at_time') or '')[:5] or None,'text':x.get('body',''),'pic':(tid+'/'+x['photo_path']) if x.get('photo_path') else None} for x in rows('journal_entries')],
             'photos':[tid+'/'+x['path'] for x in sorted(rows('trip_photos'),key=lambda x:x.get('position',0))]}
        return json.dumps({'data':out,'error':None})
    def sign(s,paths,uid):
        out=[]
        for p in paths:
            tid=p.split('/')[0];f=s.files.get(p)
            pub=any(x['id']==tid and x.get('public_token') for x in s.t['trips'])
            if f and (pub or (uid and s.can_view(tid,uid))): out.append({'path':p,'signedUrl':'data:'+f['mime']+';base64,'+f['b64'],'error':None})
            else: out.append({'path':p,'signedUrl':None,'error':'Object not found'})
        return json.dumps({'data':out,'error':None})
    def call(s,req):
        r=json.loads(req);T=r['table'];uid=r['uid'];s.log.append((r['op'],T,json.dumps(r.get('rows'))[:160] if r.get('rows') else ''))
        if r.get('table')=='__rt': return json.dumps({'ver':s.ver,'changes':[c for c in s.changes if c[0]>r.get('since',0)]})
        if T=='__rpc' and r['op']=='public_trip': return s.public_trip(r['args'].get('p_token'))
        if T=='__storage' and r['op']=='sign': return s.sign(r['paths'],uid)
        if not uid: return json.dumps({'data':None,'error':{'message':'not logged in'}})
        if r.get('op') in ('insert','update','upsert','delete') or (r.get('table')=='__rpc' and r.get('op')!='my_invites'):
            s.ver+=1
            T0=r.get('table');rows=r.get('rows') or []
            tid=None
            if T0=='trips':
                f=[v for c,v in r.get('filters',[]) if c=='id']
                tid=f[0] if f and not isinstance(f[0],dict) else None
            elif rows and isinstance(rows[0],dict) and rows[0].get('trip_id'): tid=rows[0]['trip_id']
            else:
                f=[v for c,v in r.get('filters',[]) if c=='trip_id']
                tid=f[0] if f and not isinstance(f[0],dict) else None
            ev='DELETE' if r.get('op')=='delete' else 'UPDATE'
            if ev=='DELETE' and T0!='trips': tid=None   # RLS: 삭제 알림에는 id만
            if T0=='trip_messages':
                if r.get('op')=='insert':
                    for row in rows: s.changes.append([s.ver,T0,row['trip_id'],'INSERT',row])
                elif r.get('op')=='delete':
                    for c,v in r.get('filters',[]):
                        if c=='id':
                            for i in (v['in'] if isinstance(v,dict) else [v]): s.changes.append([s.ver,T0,None,'DELETE',{'id':i}])
            else: s.changes.append([s.ver,T0,tid,ev])
        if T=='__rpc':
            op=r['op'];a=r['args'];em=(r.get('email') or '').lower()
            M=s.t['trip_members']
            def member(tid): return any(m['trip_id']==tid and m.get('user_id')==uid for m in M)
            def err(msg): return json.dumps({'data':None,'error':{'message':msg}})
            if op=='delete_my_account':
                own=[x['id'] for x in s.t['trips'] if x.get('owner_id')==uid]
                for tb in list(s.t.keys()):
                    if tb=='trips': s.t[tb]=[x for x in s.t[tb] if x['id'] not in own]
                    elif s.t[tb] and isinstance(s.t[tb][0],dict) and 'trip_id' in s.t[tb][0]: s.t[tb]=[x for x in s.t[tb] if x.get('trip_id') not in own]
                for m in s.t['trip_members']:
                    if m.get('user_id')==uid: m['user_id']=None;m['email']=None
                s.deleted=getattr(s,'deleted',[])+[uid]
                return json.dumps({'data':None,'error':None})
            if op=='my_invites':
                out=[]
                for m in M:
                    if m.get('user_id') is None and m.get('email') and m['email'].lower()==em and not member(m['trip_id']):
                        t=[x for x in s.t['trips'] if x['id']==m['trip_id']][0]
                        out.append({'member_id':m['id'],'trip_id':t['id'],'title':t['title'],'start_date':t['start_date'],'end_date':t['end_date'],'role':m['role'],'inviter':'주인'})
                return json.dumps({'data':out,'error':None})
            if op=='accept_invite':
                for m in M:
                    if m['id']==a['p_member'] and m.get('user_id') is None and (m.get('email') or '').lower()==em and not member(m['trip_id']):
                        m['user_id']=uid;m['status']='accepted'
                        if not m.get('display_name'): m['display_name']='사용자'+uid
                        return json.dumps({'data':m['trip_id'],'error':None})
                return err('수락할 수 있는 초대가 없어요')
            if op=='decline_invite':
                for m in list(M):
                    if m['id']==a['p_member'] and m.get('user_id') is None and (m.get('email') or '').lower()==em:
                        if m['status']=='pending': M.remove(m)
                        else: m['email']=None
                return json.dumps({'data':None,'error':None})
            if op=='join_by_link':
                t=[x for x in s.t['trips'] if x.get('link_token')==a['p_token'] and x.get('general_access')=='link']
                if not t: return err('링크가 만료됐거나 공유가 꺼져 있어요')
                t=t[0]
                if member(t['id']): return json.dumps({'data':t['id'],'error':None})
                for m in M:
                    if m['trip_id']==t['id'] and m.get('user_id') is None and (m.get('email') or '').lower()==em and em:
                        m['user_id']=uid;m['status']='accepted';return json.dumps({'data':t['id'],'error':None})
                M.append({'id':str(uuid.uuid4()),'trip_id':t['id'],'user_id':uid,'email':em,'display_name':'사용자'+uid,'role':t.get('link_role','viewer'),'status':'accepted'})
                return json.dumps({'data':t['id'],'error':None})
            if op in ('restore_trash','restore_deleted'):
                if op=='restore_trash': rs=[x for x in s.t['trash'] if x['id']==a['p_id']]
                else: rs=sorted([x for x in s.t['trash'] if x['kind']==a['p_kind'] and x['item_id']==a['p_item']],key=lambda x:x['deleted_at'])[-1:]
                if not rs: return err('이미 되돌렸거나 휴지통에서 지워졌어요') if op=='restore_trash' else json.dumps({'data':None,'error':None})
                x=rs[0]
                if not s.trash_can(x,uid): return err('여행 주인만 되돌릴 수 있어요' if x['kind']=='trip' else '이 여행을 편집할 수 있는 사람만 되돌릴 수 있어요')
                if x['kind']!='trip' and not any(t['id']==x['trip_id'] for t in s.t['trips']): return err('여행이 지워져 있어요. 여행을 먼저 되돌려 주세요')
                s.trash_restore(x,uid); s.t['trash'].remove(x)
                return json.dumps({'data':x['trip_id'],'error':None})
            if op=='delete_trash':
                rs=[x for x in s.t['trash'] if x['id']==a['p_id']]
                if rs:
                    if not s.trash_can(rs[0],uid): return err('지울 권한이 없어요')
                    s.t['trash'].remove(rs[0])
                    if rs[0]['kind']=='trip': s.t['trash']=[x for x in s.t['trash'] if not (x['kind']!='trip' and x['trip_id']==rs[0]['item_id'])]
                return json.dumps({'data':None,'error':None})
            if op=='trash_expired':
                import datetime
                lim=(datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(days=30)).isoformat()
                out=[{'id':x['id'],'kind':x['kind'],'trip_id':x['trip_id'],'photo_path':x['payload'].get('row',{}).get('photo_path')} for x in s.t['trash'] if x['deleted_at']<lim and s.trash_can(x,uid)]
                return json.dumps({'data':out,'error':None})
            if op=='set_public_link':
                if not any(m['trip_id']==a['p_trip'] and m.get('user_id')==uid and m.get('role')=='owner' for m in M): return err('여행을 만든 사람만 공개 링크를 켜고 끌 수 있어요')
                t=[x for x in s.t['trips'] if x['id']==a['p_trip']][0]
                t['public_token']=(t.get('public_token') or uuid.uuid4().hex+uuid.uuid4().hex) if a['p_on'] else None
                return json.dumps({'data':t['public_token'],'error':None})
            return err('unknown rpc '+op)
        if T=='__storage':
            op=r['op']
            def tid(p): return p.split('/')[0]
            def is_editor(t): return any(m['trip_id']==t and m.get('user_id')==uid and m.get('role') in('owner','editor') for m in s.t['trip_members'])
            if op=='upload':
                if not is_editor(tid(r['path'])): return json.dumps({'data':None,'error':{'message':'new row violates row-level security policy','statusCode':'403'}})
                if r['path'] in s.files and not r['upsert']: return json.dumps({'data':None,'error':{'message':'The resource already exists','statusCode':'409'}})
                s.files[r['path']]={'b64':r['data'],'mime':r['mime']}; return json.dumps({'data':{'path':r['path']},'error':None})
            if op=='download':
                f=s.files.get(r['path'])
                if not f or not s.can_view(tid(r['path']),uid): return json.dumps({'data':None,'error':{'message':'Object not found','statusCode':'404'}})
                return json.dumps({'data':f,'error':None})
            if op=='remove':
                out=[]
                for p in r['paths']:
                    if p in s.files and is_editor(tid(p)): del s.files[p]; out.append(p)
                return json.dumps({'data':out,'error':None})
            if op=='list':
                if not s.can_view(r['prefix'],uid): return json.dumps({'data':[],'error':None})
                return json.dumps({'data':[{'name':p.split('/',1)[1]} for p in s.files if p.startswith(r['prefix']+'/')],'error':None})
        def m1(row,c,v):
            if not isinstance(v,dict): return str(row.get(c))==str(v)
            if 'gte' in v: return row.get(c) is not None and row.get(c)>=v['gte']
            if 'nin' in v: return str(row.get(c)) not in [str(x) for x in v['nin']]
            return str(row.get(c)) in [str(x) for x in v['in']]
        def match(row): return all(m1(row,c,v) for c,v in r['filters'])
        def tripof(row,TT=None):
            TT=TT or T
            if TT=='trips': return row['id']
            if TT=='expense_splits':
                ex=[e for e in s.t['expenses'] if e['id']==row['expense_id']]; return ex[0]['trip_id'] if ex else None
            return row['trip_id']
        def visible(row):
            if T=='trash': return row['owner_id']==uid if row['kind']=='trip' else s.can_view(row['trip_id'],uid)
            return s.can_view(tripof(row),uid)
        def is_owner(tid): return any(m['trip_id']==tid and m['user_id']==uid and m.get('role')=='owner' for m in s.t['trip_members'])
        if r['op']=='select' and T=='profiles':
            ids=[v for c,v in r['filters'] if c=='id']
            ids=ids[0]['in'] if ids and isinstance(ids[0],dict) else ids
            return json.dumps({'data':[{'id':i,'name':'사용자'+str(i)[-1],'avatar_url':''} for i in ids],'error':None})
        if r['op']=='select':
            rows=[dict(x) for x in s.t[T] if visible(x) and match(x)]
            if T=='trips' and r.get('cols'):
                for sub in ['trip_stops','events','event_categories','trip_members','expenses','packing_items','journal_entries','trip_photos','trip_messages']:
                    if sub+'(' in r['cols']:
                        for x in rows:
                            x[sub]=[dict(y) for y in s.t[sub] if y['trip_id']==x['id']]
                            if sub=='expenses':
                                for e in x[sub]: e['expense_splits']=[dict(z) for z in s.t['expense_splits'] if z['expense_id']==e['id']]
            return json.dumps({'data':rows,'error':None})
        if T=='trash' and r['op']!='select': return json.dumps({'data':None,'error':{'message':'permission denied for table trash'}})
        if r['op']=='insert':
            out=[]
            for row in r['rows']:
                row=dict(row)
                if T not in('trips',) and not s.can_view(tripof(row),uid): return json.dumps({'data':None,'error':{'message':'RLS '+T}})
                if T=='trips':
                    if row.get('owner_id')!=uid: return json.dumps({'data':None,'error':{'message':'RLS trips'}})
                    row['id']=str(uuid.uuid4()); row['link_token']=uuid.uuid4().hex; s.t['trip_members'].append({'id':str(uuid.uuid4()),'trip_id':row['id'],'user_id':uid,'role':'owner','status':'accepted','display_name':'나','email':None})
                if T!='trips': row.setdefault('id',str(uuid.uuid4()))
                s.t[T].append(row);out.append(row)
            d=(out[0] if r.get('single') else out) if r.get('ret') else None
            return json.dumps({'data':d,'error':None})
        if r['op']=='upsert':
            for row in r['rows']:
                if not s.can_view(tripof(row),uid): return json.dumps({'data':None,'error':{'message':'RLS '+T}})
                keys=(r.get('conflict') or ('id' if 'id' in row else 'trip_id,position')).split(',')
                ex=[x for x in s.t[T] if all(str(x.get(k))==str(row.get(k)) for k in keys)]
                if ex:
                    if not s.can_view(tripof(ex[0]),uid): return json.dumps({'data':None,'error':{'message':'RLS upd'}})
                    if not r.get('ignore'): ex[0].update(row)
                else:
                    nr=dict(row);nr.setdefault('id',str(uuid.uuid4()));s.t[T].append(nr)
            return json.dumps({'data':None,'error':None})
        if r['op']=='update':
            out=[]
            for x in s.t[T]:
                if visible(x) and match(x): x.update(r['rows'][0]); out.append(x)
            return json.dumps({'data':out if r.get('ret') else None,'error':None})
        if r['op']=='delete':
            out=[]
            for x in list(s.t[T]):
                if not match(x): continue
                if T=='trips':
                    if x['owner_id']!=uid: continue
                    s.trash_put('trip',x,uid)
                    gone=[e['id'] for e in s.t['expenses'] if e['trip_id']==x['id']]
                    s.t['expense_splits']=[z for z in s.t['expense_splits'] if z['expense_id'] not in gone]
                    for sub in ['trip_stops','events','event_categories','expenses','packing_items','journal_entries','trip_photos','trip_messages']: s.t[sub]=[y for y in s.t[sub] if y['trip_id']!=x['id']]
                    s.t['trip_members']=[y for y in s.t['trip_members'] if y['trip_id']!=x['id']]
                elif T=='trip_members':
                    if x.get('user_id')!=uid and not is_owner(x['trip_id']): continue
                    s.t['expense_splits']=[z for z in s.t['expense_splits'] if z['member_id']!=x['id']]
                elif not visible(x): continue
                if T=='trip_messages' and x.get('author_id')!=uid: continue
                if T in ('events','expenses','journal_entries') and not (T=='events' and x.get('is_auto')):
                    s.trash_put({'events':'event','expenses':'expense','journal_entries':'journal'}[T],x,uid)
                if T=='expenses': s.t['expense_splits']=[z for z in s.t['expense_splits'] if z['expense_id']!=x['id']]
                s.t[T].remove(x); out.append(x)
            return json.dumps({'data':out if r.get('ret') else None,'error':None})
