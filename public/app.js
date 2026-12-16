const icons = {
  Dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  Board:'M3 4h4v16H3z M10 4h4v10h-4z M17 4h4v13h-4z',
  List:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',
  Roadmap:'M4 3v18M8 5h9v3H8z M12 11h9v3h-9z M8 17h7v3H8z',
  RICE:'M4 20v-6h4v6z M10 20V9h4v11z M16 20V4h4v16z',
  panel:'M3 4h18v16H3z M10 4v16',
  plus:'M5 12h14M12 5v14', close:'M6 6l12 12M6 18L18 6',
  search:'M17 17l4 4M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
  filter:'M3 7h4m4 0h10M7 5h4v4H7zM3 17h10m4 0h4m-8-2h4v4h-4z',
  date:'M4 5h16v16H4z M4 10h16M8 3v4M16 3v4',
  reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  cube:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
  check:'M5 12l5 5 9-10', arrow:'M9 6l6 6-6 6',
  Urgent:'M12 5v9M12 18v1', High:'M5 19v-4M12 19V9M19 19V4',
  Medium:'M5 19v-4M12 19V9', Low:'M5 19v-4'
}
const team = ['Maya Chen','Alex Morgan','Sam Rivera','Nina Patel','Theo Park']
const labels = ['Feature','Bug','Design','Improvement']
const blankFilters = () => ({status:'',priority:'',assignee:'',label:''})
const byDate = (a,b) => (a.dueDate || 'z').localeCompare(b.dueDate || 'z')
const app = Vue.createApp({
  data: () => ({
    statuses, priorities, team, labels, pages:['Dashboard','Board','List','Roadmap','RICE'],
    page:'Board', collapsed:false, mobile:false, tasks:[], activity:[], busy:false, error:'',
    query:'', filters:blankFilters(), filtering:false, sort:'', direction:1,
    draft:null, dragged:null, over:'', today:new Date().toISOString().slice(0,10)
  }),
  computed:{
    stats(){ return summarize(this.tasks,this.today) },
    upcoming(){ return this.tasks.filter(t=>t.status!=='Done' && t.dueDate>=this.today).sort(byDate) },
    options(){
      return {status:statuses, priority:priorities,
        assignee:[...new Set([...team,...this.tasks.map(t=>t.assignee).filter(Boolean)])],
        label:[...new Set([...labels,...this.tasks.map(t=>t.label)])]}
    },
    active(){ return Object.values(this.filters).filter(Boolean).length },
    visible(){
      const search = this.query.trim().toLowerCase()
      return this.tasks.filter(t=>Object.entries(this.filters).every(([k,v])=>!v || t[k]===v)
        && [t.id,t.title,t.description,t.assignee,t.label].join(' ').toLowerCase().includes(search))
    },
    rows(){
      const key = this.sort
      if(this.page==='RICE') return [...this.visible].sort((a,b)=>(b.riceScore??-1)-(a.riceScore??-1))
      if(!key) return this.visible
      return [...this.visible].sort((a,b)=>this.direction*(key==='dueDate'?byDate(a,b):
        this.options[key].indexOf(a[key])-this.options[key].indexOf(b[key])))
    },
    months(){
      const groups = new Map()
      for(const task of [...this.visible].sort(byDate)){
        const month = task.dueDate.slice(0,7) || 'Unscheduled'
        if(!groups.has(month)) groups.set(month,[])
        groups.get(month).push(task)
      }
      return [...groups].map(([month,tasks])=>({tasks,stats:summarize(tasks),
        title:month==='Unscheduled'?month:new Date(month+'-01T12:00').toLocaleDateString('en-US',{month:'long',year:'numeric'})}))
    },
    preview(){
      try { return this.formatScore(score(this.draft.rice)) } catch { return '—' }
    }
  },
  methods:{
    formatScore(n){return n==null?'—':n.toLocaleString('en-US',{maximumFractionDigits:2})},
    date(d){return d?new Date(d+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):'No date'},
    initials(name){return name?name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase():'?'},
    clear(){this.query='';this.filters=blankFilters();this.filtering=false},
    navigate(page,label=''){
      this.clear()
      this.page=page
      this.filters.label=label
      this.mobile=false
    },
    order(key){
      this.direction=this.sort===key?-this.direction:1
      this.sort=key
    },
    edit(task,status='To Do'){
      this.draft=task?JSON.parse(JSON.stringify(task)):
        {title:'',description:'',status,priority:this.filters.priority||'Medium',label:this.filters.label||'Feature',
         assignee:this.filters.assignee||'',dueDate:'',rice:null}
      this.error=''
      this.filtering=false
      this.$nextTick(()=>this.$refs.dialog.showModal())
    },
    toggleRice(){
      this.draft.rice=this.draft.rice?null:{reach:100,impact:1,confidence:80,effort:1}
    },
    save(){
      const {id,createdAt,riceScore,...fields}=this.draft
      this.run(id?'tasks/'+id:'tasks',id?'PATCH':'POST',fields)
    },
    remove(){
      if(confirm('Delete '+this.draft.id+' permanently?')) this.run('tasks/'+this.draft.id,'DELETE')
    },
    reset(){
      if(confirm('Replace all shared tasks and activity with demo data?')) this.run('reset','POST')
    },
    drop(status){
      if(this.dragged && this.dragged.status!==status) this.run('tasks/'+this.dragged.id,'PATCH',{status})
      this.dragged=null
      this.over=''
    },
    async run(path,method,body){
      if(this.busy)return
      this.busy=true
      this.error=''
      try{
        if(path){
          const res=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
          if(!res.ok) throw new Error((await res.json()).error)
          this.$refs.dialog.close()
          if(path==='reset'||method==='POST')this.clear()
          this.mobile=false
        }
        const res=await fetch('/api/workspace')
        if(!res.ok)throw new Error('Could not load workspace.')
        const data=await res.json()
        this.tasks=data.tasks
        this.activity=data.activity
        this.today=new Date().toISOString().slice(0,10)
      }catch(e){this.error=e.message}
      finally{this.busy=false}
    }
  },
  mounted(){this.run()}
})
app.component('icon',{props:['name'],setup:()=>({icons}),template:
  '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path :d="icons[name]"/></svg>'})
app.mount('#app')
