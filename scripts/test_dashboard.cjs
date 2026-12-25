// Offline JavaScript smoke test with a minimal DOM stub, no external packages.
// This validates data binding and generated markup, not browser visual layout.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const data=html.match(/<script id="research-data" type="application\/json">([\s\S]*?)<\/script>/)[1];
const code=html.match(/<script>\s*([\s\S]*?)<\/script>\s*<\/body>/)[1];
class Element {
 constructor(id){this.id=id;this._html="";this.value="";this.textContent="";this.hidden=false;this.children=[];this.firstChild={textContent:""};this.classList={contains:x=>x==="panel"};this.dataset={tab:id};}
 set innerHTML(value){this._html=value;const m=value.match(/^<option value="([^"]*)"/);if(m)this.value=m[1];}
 get innerHTML(){return this._html}
 addEventListener(){}
 setAttribute(k,v){this[k]=v;}
}
const ids=new Map();function get(id){if(!ids.has(id))ids.set(id,new Element(id));return ids.get(id)}
get("research-data").textContent=data;
for(const [id,value] of Object.entries({dataset:"reference","chart-format":"north",tier:"all",metric:"solar_relative_resid","stage-body":"Moon","file-filter":""}))get(id).value=value;
const tabs=["overview","charts","trajectory","dates","researchers","residuals","texts","method","files"].map(get);
get("register-doc").children=[{textContent:"Rohiṇī",hidden:false},{textContent:"Other",hidden:false}];
const loc={hash:""},context={document:{getElementById:get,querySelectorAll:s=>s===".panel"||s==="#nav button"?tabs:[]},location:loc,history:{replaceState:(_,__,h)=>loc.hash=h},window:{addEventListener(){},scrollTo(){}},console};
vm.createContext(context);vm.runInContext(code,context);
const D=JSON.parse(data),count=(id,p)=>[...get(id).innerHTML.matchAll(p)].length;
assert.equal(count("metrics",/class="stat"/g),4);
assert.equal(count("south",/class="number"/g),12);
assert.equal(count("birth-gallery",/class="number"/g),84);
get("chart-format").value="south";get("chart-format").onchange();
assert.equal(count("south",/class="sign /g),12);
assert.equal(count("graha-table",/<tr>/g),11);
assert.match(get("south").innerHTML,/Kṛṣṇa/);
assert.equal(count("birth-gallery",/data-chart-person=/g),7);
assert.equal(count("person",/<option/g),7);
get("person").value="Nakula";get("person").onchange();
assert.match(get("chart-status").innerHTML,/Illustrative/);
assert.equal(count("graha-table",/<tr>/g),11);
assert.equal(D.twin_births.length,36);assert.equal(D.twins.length,360);
assert.equal(D.researcher_charts.authors.length,6);
assert.equal(D.researcher_charts.authors.reduce((n,a)=>n+a.branches.length,0),8);
assert.match(get("author-chart-Raman").innerHTML,/35\.482/);
assert.match(get("author-chart-Fagan").innerHTML,/5\/8/);
assert.match(get("author-chart-Rao").innerHTML,/not a same-date error/);
assert.match(get("author-chart-Rajaram").innerHTML,/No source natal positions published/);
assert.equal(count("author-summary-table",/class="compare-person"/g),9);
assert.equal(count("author-summary-table",/class="comparison-table"/g),26);
assert.equal(Object.keys(D.researcher_charts.witnesses).length,21);
assert.match(get("author-summary-table").innerHTML,/Consolidated planetary deviation matrix/);
const matrix=get("author-summary-table").innerHTML.match(/class="comparison-table-wrap comparison-matrix"[\s\S]*?<\/table>/)[0];
const matrixRows=[...matrix.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(m=>m[1]);
assert.equal(matrixRows.length,13); // heading + ten grahas/lagna + two Sun–Moon angles
assert.equal([...matrixRows[0].matchAll(/<th scope="col">/g)].length,11);
const cells=row=>[...row.matchAll(/<td>([\s\S]*?)<\/td>/g)].map(m=>m[1]);
const checkVal=(cell,v)=>assert.ok(cell.includes(v.toFixed(3)+"°"),v+" not found in cell");
for(const [i,b] of Object.keys(D.researcher_charts.common_native).entries()){
 const row=matrixRows[i+1],c=cells(row);
 assert.equal(c.length,10);
 checkVal(c[0],D.researcher_charts.common_native[b]);
 for(const [j,a] of D.researcher_charts.authors.entries()){
  const pos=a.common.find(r=>r.body===b),cell=c[j+1];
  if(pos.source_lon!==null){checkVal(cell,pos.source_lon);checkVal(cell,pos.source_minus_common_deg);}
  else if(pos.source_sign===null)assert.match(cell,/Not published/);
  else assert.ok(cell.includes(D.researcher_charts.signs[pos.source_sign]));
  for(const branch of a.branches){
   const v=branch.rows.find(r=>r.body===b);
   checkVal(cell,v.native_lon);checkVal(cell,v.native_minus_common_deg);
  }
 }
 for(const [j,y] of ["3227","4533"].entries())checkVal(c[7+j],D.researcher_charts.dated_references[y][b]);
 assert.match(c[9],/Bhāgavata|Viṣṇu|Garga/);
}
for(const [i,k] of ["ashtami","yoga"].entries()){
 const row=matrixRows[11+i],c=cells(row);assert.equal(c.length,10);
 for(const [j,a] of D.researcher_charts.authors.entries()){
  const v=a.source_chart_gate_values[k];if(v!==null)checkVal(c[j+1],v);
  for(const br of a.branches)checkVal(c[j+1],br.text_gates.angular[2+i].native_deg);
 }
 assert.match(c[9],/Garga/);
}
assert.match(matrix,/tabindex="0"/);
assert.match(get("author-summary-table").innerHTML,/Green · \|Δ\|/);
assert.match(get("author-summary-table").innerHTML,/not historical validity/);
for(const id of ["birth-chart-key","research-chart-key"]){
 assert.match(get(id).innerHTML,/How to read the Vedic charts/);
 assert.match(get(id).innerHTML,/Sūrya · Sun/);
 assert.match(get(id).innerHTML,/Rāhu · Ascending lunar node/);
 assert.match(get(id).innerHTML,/absolute nirayaṇa longitude/);
}

assert.match(get("author-summary-table").innerHTML,/delta large/);
assert.match(get("author-summary-table").innerHTML,/Δ Ref/);
assert.match(get("author-summary-table").innerHTML,/Moonrise|moonrise/);
assert.match(get("author-summary-table").innerHTML,/Karaṇa/);
assert.match(get("author-summary-table").innerHTML,/Named lunar month/);
assert.match(get("author-summary-table").innerHTML,/Solar-relative/);
assert.match(get("author-summary-table").innerHTML,/boundary miss/);
assert.match(get("author-summary-table").innerHTML,/ViP_5,1.78/);
assert.match(get("author-summary-table").innerHTML,/SS 2.64–65/);
assert.match(get("author-summary-table").innerHTML,/01,115.028d@067_0061–0062/);
assert.match(get("author-summary-table").innerHTML,/Yugala bave; Wisdomlib vave/);
assert.ok(D.researcher_charts.authors.every(a=>a.common.length===10));
assert.equal(D.researcher_charts.authors[0].branches[0].text_gates.angular.length,5);
assert.ok(Math.abs(D.researcher_charts.authors[0].branches[0].rows[0].signed_residual-9.492146915609737)<1e-9);
assert.ok(D.researcher_charts.authors[4].branches[0].rows.every(x=>x.signed_residual===null&&x.native_minus_common_deg!==null));
for(const key of ["Bansal","Gyananand","Rajaram"]){
 get("research-chart-format").value="north";get("research-chart-format").onchange();
 assert.equal(count("author-chart-"+key,/class="blank-house"/g),12);
 const card=get("author-chart-"+key).innerHTML.split("</article>")[0];
 assert.ok(!card.includes('class="planet"')&&!card.includes('lagna-fill'));
}

get("research-calendar").value="Gregorian";get("research-calendar").onchange();
assert.match(get("author-chart-Raman").innerHTML,/41\.915/);
get("research-chart-format").value="south";get("research-chart-format").onchange();
assert.equal(count("author-chart-Raman",/class="sign /g),36);
assert.equal(count("author-chart-Rao",/class="sign /g),24);
for(const key of ["Bansal","Gyananand","Rajaram"]){
  const card=get("author-chart-"+key).innerHTML.split("</article>")[0];
  assert.equal([...card.matchAll(/class="sign /g)].length,12);
  assert.ok(!card.includes('class="graha"'));
}

assert.match(html,/id="complete-verse-doc"/);
assert.match(html,/01,115.028d@067_0062/);
assert.match(html,/GS 1.10.45/);
assert.match(html,/YV VJ 43/);
assert.match(html,/SS chapter 14/);
assert.equal(D.researcher_dates.length,4);
assert.equal(count("researcher-summary",/<tr>/g),5);
assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(parseCSV("a,b\\r\\n1,\\\"two, three\\\"\\r\\n"))',context)),[["a","b"],["1","two, three"]]);
get("dataset").value="nominal";get("dataset").onchange();assert.equal(count("seed",/<option/g),17);
get("dataset").value="dated";get("dataset").onchange();assert.equal(count("seed",/<option/g),2);
get("seed").value="4533";get("seed").onchange();assert.match(get("south").innerHTML,/4533 BCE/);
assert.equal(count("groups-table",/<tr>/g),241);
get("tier").value="nominal_years";get("tier").onchange();assert.ok(count("groups-table",/<tr>/g)>1&&count("groups-table",/<tr>/g)<241);
get("stage-body").value="Venus";get("stage-body").onchange();assert.match(get("stage-table").innerHTML,/36\.491869/);
get("scenario").value=String(D.audit.scenarios.findIndex(x=>x.source==="Fagan"));get("scenario").onchange();
assert.match(get("scenario-info").textContent,/Sign-only/);assert.equal(count("resid-table",/<tr>/g),9);
get("text-search").value="Rohiṇī";get("text-search").oninput();assert.match(get("text-matches").textContent,/1 matching/);get("clear-text").onclick();
assert.equal(count("file-table",/<tr>/g),D.files.length+1);
get("file-search").value="native_model.py";get("file-search").oninput();assert.equal(count("file-table",/<tr>/g),2);
for(const tab of tabs){vm.runInContext('openTab('+JSON.stringify(tab.id)+')',context);assert.equal(tab.hidden,false);}
for(const f of D.files){assert.ok(fs.existsSync(path.join(root,f.path)),f.path)}
console.log("PASS: data/rendering smoke test; all tabs, 17 seeds, 2 dated charts, 240 groups, Raman/Fagan selectors, text/file filters, inventory.");
