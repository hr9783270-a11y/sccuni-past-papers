(()=>{'use strict';const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
 const menu=$('.mobile-browse');menu?.addEventListener('click',()=>{let open=$('#sidebar').classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
 const regions=$$('.region-card'),boards=$$('.board-node');
 // The native details[name] accordion is also enforced explicitly for older browsers.
 function oneOpen(items){for(const item of items)item.addEventListener('toggle',()=>{if(item.open)for(const other of items){if(other!==item&&other.open)other.open=false}})}
 oneOpen(regions);oneOpen(boards);
 $('.side-search')?.addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();let first=null;
 for(const region of regions){let regionMatch=region.querySelector('.rg-name').textContent.toLowerCase().includes(q);let matches=0;for(const board of region.querySelectorAll('.board-node')){let match=!q||regionMatch||board.textContent.toLowerCase().includes(q);board.hidden=!match;if(match){matches++;if(!first)first={region,board}}}region.hidden=!matches}
 $('#sidebar-empty').hidden=!!first;
 if(q&&first){first.region.open=true;first.board.open=true}
 });
 const dialog=$('#feedback-dialog');
 $$('[data-feedback]').forEach(b=>b.addEventListener('click',()=>{if(dialog&&!dialog.open){$('#feedback-status').hidden=true;dialog.showModal()}}));
 dialog?.querySelector('.dialog-close')?.addEventListener('click',()=>dialog.close());
 dialog?.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 $('#feedback-form')?.addEventListener('submit',e=>{e.preventDefault();const status=$('#feedback-status');status.textContent='Your feedback draft is ready. This is a front-end preview; no report has been sent.';status.hidden=false});
 const workspace=$('#paper-workspace');if(!workspace)return;let factor=1,auto=true;
 function fit(){for(let sheet of $$('.exam-paper-sheet')){let width=sheet.parentElement.clientWidth-16,fit=Math.min(1,width/1240),min=window.innerWidth<=720?.63:fit;sheet.style.setProperty('--paper-zoom',String(auto?Math.max(min,fit):Math.min(1.75,Math.max(.24,fit*factor))))}}
 $$('[data-view]').forEach(b=>b.addEventListener('click',()=>{workspace.className='view-'+b.dataset.view;$$('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}));
 $$('[data-zoom]').forEach(b=>b.addEventListener('click',()=>{let z=b.dataset.zoom;if(z==='fit'){factor=1;auto=false}else{if(auto){auto=false;factor=window.innerWidth<=720?Math.max(1,.63/Math.min(1,($('.paper-viewport').clientWidth-16)/1240)):1}factor*=z==='in'?1.2:1/1.2}fit()}));
 function preparePrint(){for(const p of $$('.paper-page')){if(getComputedStyle(p).display==='none')continue;let h=Math.max(1754,p.scrollHeight,p.offsetHeight);p.style.setProperty('--print-scale',String(Math.min(780/1240,1080/h)))}}
 // Used by both browser Print and build-time Chromium PDF generation.
 window.prepareExamPrint=preparePrint;
 fit();window.addEventListener('resize',fit,{passive:true});
 document.fonts?.ready.then(()=>{fit();preparePrint()});
 $$('[data-print]').forEach(b=>b.addEventListener('click',async()=>{await document.fonts?.ready;preparePrint();window.print()}));window.addEventListener('beforeprint',()=>{if(!$$('.paper-page').every(p=>p.style.getPropertyValue('--print-scale')))preparePrint()});
})();
