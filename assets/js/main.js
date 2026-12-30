/* ============================================================
   云暖・旅居 · 共享脚本 v2
   职责：移动菜单、体验包组合器、联系表单、FAQ 手风琴、
        悬浮咨询条（电话 + 意向弹窗 + 返回顶部）、平滑滚动。
   数据忠实于品牌站内容；新增交互均为本地展示。
   ============================================================ */
(function(){
  "use strict";
  var $ = function(s, el){ return (el || document).querySelector(s); };
  var $$ = function(s, el){ return Array.prototype.slice.call((el||document).querySelectorAll(s)); };

  /* ---------- 飞书 webhook：留言实时推送 ---------- */
  var FEISHU_WEBHOOK = "https://open.feishu.cn/open-apis/bot/v2/hook/5a2cd03e-c269-49c6-83c9-51fd46ce0f07";
  function sendFeishu(title, lines){
    // 所有消息必须包含"云暖"关键词（飞书安全设置）
    var text = "【云暖·旅居】" + title + "\n" + lines.join("\n");
    return fetch(FEISHU_WEBHOOK, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({msg_type: "text", content: {text: text}})
    }).catch(function(e){ return {ok:false}; });
  }

  /* ---------- 平滑滚动 ---------- */
  document.documentElement.style.scrollBehavior = "smooth";

  /* ---------- 移动菜单 ---------- */
  var toggle = $(".nav-toggle");
  var nav = $("#site-nav");
  var closeBtn = $(".nav-close");
  var openNav = function(){ if(nav){ nav.classList.add("is-open"); } if(toggle){ toggle.setAttribute("aria-expanded","true"); } };
  var closeNav = function(){ if(nav){ nav.classList.remove("is-open"); } if(toggle){ toggle.setAttribute("aria-expanded","false"); } };
  if(toggle && nav){
    toggle.addEventListener("click", function(){ nav.classList.contains("is-open") ? closeNav() : openNav(); });
  }
  if(closeBtn){ closeBtn.addEventListener("click", closeNav); }
  document.addEventListener("click", function(e){
    if(nav && nav.classList.contains("is-open") && !e.target.closest(".site-nav") && !e.target.closest(".nav-toggle")) closeNav();
  });
  $$("[data-nav]").forEach(function(a){ a.addEventListener("click", closeNav); });

  /* ---------- 返回顶部 ---------- */
  var backTop = $("#back-top");
  if(backTop){
    var show = function(){ backTop.classList.toggle("is-on", window.scrollY > 480); };
    window.addEventListener("scroll", show, {passive:true}); show();
    backTop.addEventListener("click", function(){ window.scrollTo({top:0, behavior:"smooth"}); });
  }

  /* ---------- 意向弹窗（全站悬浮咨询条） ---------- */
  var leadBtn = $("#cta-lead");
  var leadModal = $("#lead-modal");
  if(leadBtn && leadModal){
    var openLead = function(){ leadModal.hidden = false; leadModal.classList.add("is-open"); document.body.style.overflow = "hidden"; var f=$("#lead-form"); if(f){ var n=f.querySelector("[name=lead-name]"); if(n){ try{n.focus();}catch(_){} } } };
    var closeLead = function(){ leadModal.classList.remove("is-open"); leadModal.hidden = true; document.body.style.overflow = ""; };
    leadBtn.addEventListener("click", openLead);
    var leadClose = $("#lead-close");
    if(leadClose){ leadClose.addEventListener("click", closeLead); }
    leadModal.addEventListener("click", function(e){ if(e.target === leadModal) closeLead(); });
    document.addEventListener("keydown", function(e){ if(e.key === "Escape") closeLead(); });
    var leadForm = $("#lead-form");
    if(leadForm){
      leadForm.addEventListener("submit", function(e){
        e.preventDefault();
        var name = leadForm.querySelector("[name=lead-name]").value.trim();
        var contact = leadForm.querySelector("[name=lead-contact]").value.trim();
        var idea = leadForm.querySelector("[name=lead-idea]") ? leadForm.querySelector("[name=lead-idea]").value.trim() : "";
        if(!name || !contact) return;
        var btn = leadForm.querySelector("button[type=submit]");
        if(btn){ btn.disabled = true; btn.textContent = "发送中…"; }
        sendFeishu("新留言（快捷弹窗）", [
          "称呼：" + name,
          "联系方式：" + contact,
          idea ? "想住哪/住多久：" + idea : "（未填）",
          "来源页面：" + location.href
        ]).then(function(){
          var ok = $("#lead-ok");
          if(ok){ ok.hidden = false; }
          if(btn){ btn.textContent = "已提交"; }
        });
      });
    }

    // ---------- 读取URL参数，自动填入联系表单 ----------
    (function(){
      var params = new URLSearchParams(window.location.search);
      if(!params.toString()) return;
      var fn = document.getElementById("f-name");
      var fc = document.getElementById("f-contact");
      var fm = document.getElementById("f-more");
      if(fn && params.get("name")) fn.value = params.get("name");
      if(fc && params.get("contact")) fc.value = params.get("contact");
      if(fm && params.get("idea")) fm.value = params.get("idea");
      if(fm && params.get("plan")) fm.value = params.get("plan");
    })();
  }

  /* ---------- FAQ 手风琴 ---------- */
  $$(".faq-item").forEach(function(item){
    var btn = item.querySelector("h3 button");
    if(!btn) return;
    var a = item.querySelector(".faq-a");
    btn.addEventListener("click", function(){
      var isOpen = item.classList.contains("is-open");
      $$(".faq-item.is-open").forEach(function(o){ o.classList.remove("is-open"); var ob=o.querySelector("h3 button"); if(ob) ob.setAttribute("aria-expanded","false"); var oa=o.querySelector(".faq-a"); if(oa) oa.style.maxHeight = null; });
      if(!isOpen){ item.classList.add("is-open"); btn.setAttribute("aria-expanded","true"); if(a){ a.style.maxHeight = a.scrollHeight + "px"; } }
    });
  });

  /* ---------- 体验包 · 组合器（16 州勾选 + 人数/日期 → 生成定制方案详情页） ---------- */
  var pickTags = $("#pick-tags");
  if(pickTags){
    var STATE_META = {
      diqing:["迪庆","香格里拉的静谧高处"], nujiang:["怒江","三江并流的峡谷人家"], lijiang:["丽江","古城与雪山的对望"],
      dali:["大理","苍山洱海之间"], baoshan:["保山","腾冲的温泉与古镇"], dehong:["德宏","边境线上的傣乡"],
      lincang:["临沧","佤乡与茶山"], puer:["普洱","茶山雾里的栖居"], xishuangbanna:["西双版纳","北回归线的雨林"],
      chuxiong:["楚雄","彝州的山川旧事"], kunming:["昆明","春城的晨昏"], yuxi:["玉溪","高原湖群的光"],
      qujing:["曲靖","珠江源头的辽阔"], zhaotong:["昭通","乌蒙山的云上人家"], honghe:["红河","元阳梯田的晨雾"], wenshan:["文山","喀斯特的山水"] };
    var LIFE_THEMES = [
      ["菜市场日","跟管家认摊、买当季菜，回来做一顿家常饭。"],
      ["朋友家饭局日","去本地人家做客，吃一顿真正的家常饭。"],
      ["温泉日","把高原的风泡进身体里，慢慢待一下午。"],
      ["非遗工坊日","白族扎染、纳西东巴、藏地手作——学一样带回家。"],
      ["自由日","晨光与风都是你的，管家不安排，随时能找到人。"]
    ];
    var picks = {}, xianPicks = {}, dur = "7", stay = "民宿（一室一厅一厨一卫）", exps = {}, svcs = {};
    var resultBox = $("#composer-result");
    var durTags = $("#dur-tags");
    var generateBtn = $("#composer-generate");
    var paxSel = $("#inp-pax");
    var paxCustom = $("#inp-pax-custom");
    if(paxSel && paxCustom){
      paxSel.addEventListener("change", function(){
        if(paxSel.value === "custom"){ paxCustom.style.display = "block"; paxCustom.focus(); }
        else { paxCustom.style.display = "none"; }
      });
    }
    function getPaxText(){
      if(paxSel.value === "custom"){
        var n = parseInt(paxCustom.value, 10);
        return (n && n > 0) ? n + " 人（自定义）" : "自定义人数（未填）";
      }
      return paxSel.value;
    }
    var startInp = $("#inp-start");
    var stayTags = $("#stay-tags"), expTags = $("#exp-tags"), svcTags = $("#svc-tags");
    var xianPanel = $("#xian-panel");
    function chosen(obj){ return Object.keys(obj).filter(function(k){return obj[k];}); }
    function addDays(s, n){ if(!s) return "待定"; var d=new Date(s+"T00:00:00"); d.setDate(d.getDate()+n); var y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,"0"),dd=String(d.getDate()).padStart(2,"0"); return y+"-"+m+"-"+dd; }
    var HERO_OF = {diqing:"diqing-hero.jpg", nujiang:"nujiang-hero.jpg", lijiang:"lijiang-hero.jpg", dali:"dali-hero.jpg",
      baoshan:"baoshan-hero.jpg", dehong:"dehong-hero.jpg", lincang:"lincang-hero.jpg", puer:"puer-hero.jpg",
      xishuangbanna:"xishuangbanna-hero.jpg", chuxiong:"chuxiong-hero.jpg", kunming:"kunming-hero.jpg", yuxi:"yuxi-hero.jpg",
      qujing:"qujing-hero.jpg", zhaotong:"zhaotong-hero.jpg", honghe:"honghe-hero.jpg", wenshan:"wenshan-hero.jpg"};
    var POOL = ["yuanyang-terraces.jpg","erhai-cormorants.jpg","lijiang-pagoda-snow.jpg","settle-life.jpg","hero-1.jpg","hero-3.jpg","hero-4.jpg","hero-6.jpg","hero-8.jpg","destination-hero.jpg"];
    function markErr(el, msg){
      if(!el) return;
      el.classList.add("is-error");
      var err = el.parentNode.querySelector(".ci-err");
      if(!err){ err = document.createElement("em"); err.className = "ci-err"; el.parentNode.appendChild(err); }
      err.textContent = msg;
      if(el.focus) el.focus();
    }
    function clearErr(){
      Array.prototype.forEach.call(arguments, function(el){
        if(!el) return;
        el.classList.remove("is-error");
        var err = el.parentNode.querySelector(".ci-err");
        if(err) err.parentNode.removeChild(err);
      });
    }
    var nameIl = $("#il-name");
    var contactIl = $("#il-contact");
    [nameIl, contactIl].forEach(function(el){
      if(el) el.addEventListener("input", function(){ clearErr(el); });
    });
    if(nameIl){
      nameIl.addEventListener("input", function(){
        var b = document.querySelector(".pd2-for b");
        if(b) b.textContent = nameIl.value.trim() || "您";
      });
    }

    function imgFor(id, i){
      if(i === 0) return "./assets/img/" + (HERO_OF[id] || "destination-hero.jpg");
      return "./assets/img/" + POOL[(i * 3 + Object.keys(HERO_OF).indexOf(id)) % POOL.length];
    }

    function renderPlan(){
      var ids = Object.keys(picks);
      if(!resultBox) return;
      if(!ids.length){ resultBox.classList.remove("is-show"); resultBox.innerHTML=""; return; }
      var per = parseInt(dur,10), total = ids.length*per;
      var pax = getPaxText();
      var start = startInp ? startInp.value : "";
      var rhythm = per===7?"一周节奏":per===15?"半月节奏":"深度节奏";
      var expList = chosen(exps), svcList = chosen(svcs);
      var owner = (nameIl && nameIl.value.trim()) ? nameIl.value.trim() : "";
      var now = new Date();
      var tStr = now.getFullYear()+"."+String(now.getMonth()+1).padStart(2,"0")+"."+String(now.getDate()).padStart(2,"0");
      var cover = "./assets/img/" + (HERO_OF[ids[0]] || "destination-hero.jpg");

      var dayNo = 1, ti = 0, daysHtml = [];
      ids.forEach(function(id, si){
        var m = STATE_META[id]||[id,""];
        for(var k=0;k<per;k++){
          var kind,title,desc;
          if(si===0&&k===0){ kind="安顿日"; title="抵达"+m[0]+" · 生活接入"; desc="管家完成「生活接入」：接站入住、家电讲解、认菜市/医院/药店的路，见管家与邻居——当天不安排任何景点。"; }
          else if(k===0){ kind="转场日"; title="转场至"+m[0]; desc="上午动车，下午安顿；下一站管家已备好入住与生活地图，行李与就医档案随行交接。转场本身是景观路。"; }
          else { var t=LIFE_THEMES[ti%LIFE_THEMES.length]; ti++; kind=t[0]; title=m[0]+" · "+t[0]; desc=t[1]; }
          daysHtml.push('<li class="pd2-day">' +
            '<div class="pd2-day-img"><img src="'+imgFor(id,k)+'" alt="'+m[0]+'" loading="lazy" decoding="async"></div>' +
            '<div class="pd2-day-body">' +
              '<div class="pd2-day-head"><span class="pd2-day-no">DAY '+dayNo+'</span><span class="pd2-day-kind">'+kind+'</span></div>' +
              '<h5>'+title+'</h5><p>'+desc+'</p>' +
            '</div></li>');
          dayNo++;
        }
      });

      var placesHtml = ids.map(function(id){
        var m = STATE_META[id]||[id,""];
        var xs = xianPicks[id] ? Object.keys(xianPicks[id]) : [];
        return '<article class="pd2-place">' +
          '<div class="pd2-place-img"><img src="./assets/img/'+(HERO_OF[id]||"destination-hero.jpg")+'" alt="'+m[0]+'" loading="lazy" decoding="async"></div>' +
          '<div class="pd2-place-body"><b>'+m[0]+'</b><span>'+m[1]+'</span>' +
          (xs.length ? '<em>重点：'+xs.join(" · ")+'</em>' : '') + '</div></article>';
      }).join("");

      var stayHtml = '<li>全程住 <b>'+stay+'</b>，一地一处，随住随停；房型与朝向按你的人数与偏好预留。</li>' +
        '<li>每州固定一处居所，不换房、不挪行李；管家提前完成清扫与生活物资配齐。</li>';

      var expDesc = {
        "温泉":"跟本地管家去真正的温泉池，不是景点，是本地人泡汤的地方。",
        "赶街":"跟管家赶本地乡街，看当季物产，吃路边摊，买新鲜菌子和野菜。",
        "灶间":"跟本地阿姨学做一道云南家常菜，从择菜到端上桌。",
        "家宴":"去本地人家做客，吃一顿真正的家常饭，不是饭店是家。",
        "茶事":"去茶山走一走，看古树、喝头道茶，跟茶农聊一年的茶事。",
        "识菌":"雨季跟本地向导进山识菌，哪些能吃哪些不能，回来端上桌。",
        "观鸟":"跟着观鸟向导走清晨的林子，认识本地花草和鸟。",
        "山径":"选一段平缓的山间步道慢慢走，不赶时间，走到哪算哪。",
        "听雨":"找个能听见雨的茶室坐一下午，泡一壶本地茶。"
      };
      var expHtml = expList.length
        ? expList.map(function(e){ return '<li class="pd2-exp"><b>'+e+'</b><span>'+(expDesc[e] || '慢慢体验当地日常。')+'</span></li>'; }).join("")
        : '<li class="pd2-exp"><b>不特别安排</b><span>日子由你自己过；管家随时能接，不打扰。</span></li>';

      var svcRows = {
        "健康监测":"每日血压/血氧记录并同步家属；本地就医绿色通道对接。",
        "护理护工保姆":"按需安排住家护理/护工/保姆，服务清单与频率写入合同。",
        "车辆接驳":"板块内车辆接驳固定预约，换车与接送不临时等。",
        "安神助眠包":"入住房内配香包、泡脚包等助眠物资，按需补给。",
        "起居管家":"一名在地起居管家，日常 2 小时到场、应急 24 小时电话在线。"
      };
      var svcHtml = svcList.length
        ? svcList.map(function(s){ return '<li><span class="pd2-tick">✓</span><div><b>'+s+'</b><span>'+svcRows[s]+'</span></div></li>'; }).join("")
        : '<li><span class="pd2-tick">✓</span><div><b>基础起居管家与就医陪诊</b><span>已含；增值项未选则不额外收费。</span></div></li>';

      resultBox.classList.add("is-show");
      resultBox.innerHTML =
        '<p class="pd2-note">已按你的勾选生成 · 下面就是完整方案</p>' +
        '<div class="plan-doc pd2">' +
          '<div class="pd2-cover" style="background-image:url('+cover+')">' +
            '<div class="pd2-veil"></div>' +
            '<span class="pd2-badge">1V1 旅居定制 · 方案草稿</span>' +
            '<div class="pd2-cover-main">' +
              '<p class="pd2-for">为 <b>'+(owner || "您")+'</b> 定制</p>' +
              '<h3>'+ids.length+' 地州 · '+total+' 天旅居方案</h3>' +
              '<p class="pd2-sub">价格 · 私人定制（签约前出具书面报价）</p>' +
            '</div>' +
            '<div class="pd2-meta">' +
              '<div class="pm"><span>出游人数</span><b>'+pax+'</b></div>' +
              '<div class="pm"><span>每州停留</span><b>'+per+' 天</b></div>' +
              '<div class="pm"><span>出发日期</span><b>'+(start||"待定")+'</b></div>' +
              '<div class="pm"><span>结束日期</span><b>'+addDays(start,total-1)+'</b></div>' +
            '</div>' +
          '</div>' +

          '<section class="pd2-sec">' +
            '<div class="pd2-sec-head"><h4>线路特色</h4><span class="pd2-sec-sub">'+rhythm+' · 一地一处，不挪行李</span></div>' +
            '<div class="pd2-places">'+placesHtml+'</div>' +
          '</section>' +

          '<section class="pd2-sec">' +
            '<div class="pd2-sec-head"><h4>每日行程（示意）</h4><span class="pd2-sec-sub">共 '+total+' 天</span></div>' +
            '<ol class="pd2-days">'+daysHtml.join("")+'</ol>' +
            '<p class="plan-note">以上为节奏示意（'+rhythm+'），具体每天安排由管家按季节、天气与你的体力逐日敲定。</p>' +
          '</section>' +

          '<section class="pd2-sec pd2-split">' +
            '<div class="pd2-half"><h4>住宿安排</h4><ul class="plan-fees">'+stayHtml+'</ul></div>' +
            '<div class="pd2-half pd2-half-img"><img src="./assets/img/'+(HERO_OF[ids[0]]||"destination-hero.jpg")+'" alt="居所" loading="lazy" decoding="async"><span>一地一处，住成日子</span></div>' +
          '</section>' +

          '<section class="pd2-sec">' +
            '<div class="pd2-sec-head"><h4>体验安排</h4><span class="pd2-sec-sub">跟着本地人过</span></div>' +
            '<ul class="pd2-exps">'+expHtml+'</ul>' +
          '</section>' +

          '<section class="pd2-sec">' +
            '<div class="pd2-sec-head"><h4>在地服务</h4></div>' +
            '<ul class="pd2-svcs">'+svcHtml+'</ul>' +
          '</section>' +

          '<section class="pd2-sec pd2-fees2">' +
            '<div class="pd2-fee-col"><h5>费用包含</h5><ul class="plan-fees">' +
              '<li>所列住宿、每日一件生活主题、起居管家服务、板块内短程转场接驳；</li>' +
              '<li>已勾选的体验项目与增值服务（健康监测/护理/车辆/助眠包等）；</li>' +
              '<li>旅游意外险（含医疗）及本地就医对接；总价含所列税费。</li>' +
            '</ul></div>' +
            '<div class="pd2-fee-col pd2-fee-excl"><h5>费用不含</h5><ul class="plan-fees">' +
              '<li>往返大交通（机票/火车）不安排、不含；</li>' +
              '<li>个人消费、自由日餐饮与自选升级项目；</li>' +
              '<li>未在方案中勾选的增值服务。</li>' +
            '</ul></div>' +
          '</section>' +

          '<section class="pd2-sec pd2-disclaim">' +
            '<h5>说明与免责</h5>' +
            '<ul class="plan-fees">' +
              '<li>本页为按你勾选生成的示意草稿，非最终合同；具体以签约前出具的书面报价与合同为准；</li>' +
              '<li>每日行程为节奏示意，管家按季节、天气与体力调整；</li>' +
              '<li>服务频率与交付标准以合同逐项约定、可勾选可验收。</li>' +
            '</ul></section>' +

          '<div class="pd2-cta">' +
            '<div class="pd2-sign">' +
              '<p class="pd2-sign-main">本方案由 <b>云暖 · 旅居</b> 编制</p>' +
              '<p class="pd2-sign-sub">'+(owner ? owner+' 专属' : "为您专属")+' · 出具日期 '+tStr+' · 顾问热线 132 0888 8618</p>' +
            '</div>' +
            '<div class="pd2-actions">' +
              '<button type="button" class="btn btn--earthen" id="plan-send">一键推给云暖总管</button>' +
              '<a class="btn btn--ink" href="tel:13208888618">直接拨打电话</a>' +
            '</div>' +
          '</div>' +
          '<p class="plan-send-hint" id="plan-send-hint" hidden></p>' +
        '</div>';

      // 一键推给云暖总管：带上方案摘要 + 清单里已填好的称呼/联系方式，直推飞书
      var planBtn = document.getElementById("plan-send");
      if(planBtn){
        var placeNames = ids.map(function(id){
          var sname = STATE_META[id][0];
          var xs = xianPicks[id] ? Object.keys(xianPicks[id]) : [];
          return xs.length ? sname + "（" + xs.join("、") + "）" : sname;
        });
        var summary = ids.length + " 个地方（" + placeNames.join("、") + "）· 每地 " + per + " 天 · 共 " + total + " 天 · " + pax + " · 住宿：" + stay;
        if(expList.length) summary += " · 体验：" + expList.join("、");
        if(svcList.length) summary += " · 服务：" + svcList.join("、");
        if(start) summary += " · 出发：" + start;
        planBtn.addEventListener("click", function(){
          var name = ($("#il-name") || {}).value || "";
          var contact = ($("#il-contact") || {}).value || "";
          var kind = ($("#il-kind") || {}).value || "";
          var need = ($("#il-need") || {}).value || "";
          var hint = $("#plan-send-hint");
          clearErr($("#il-name"), $("#il-contact"));
          if(!name.trim() || !contact.trim()){
            if(!name.trim()) markErr($("#il-name"), "请填写称呼，管家好知道你该怎么被称呼");
            if(!contact.trim()) markErr($("#il-contact"), "请填写电话或微信号，否则方案推不出去");
            return;
          }
          planBtn.disabled = true; planBtn.textContent = "发送中…";
          var lines = ["称呼：" + name.trim(), "联系方式：" + contact.trim(), "定制方案：" + summary];
          if(kind) lines.push("意向住法：" + kind);
          if(need.trim()) lines.push("特殊需求：" + need.trim());
          lines.push("来源页面：" + location.href);
          sendFeishu("新留言（清单一键直推云暖总管）", lines).then(function(){
            planBtn.textContent = "✓ 已推给云暖总管";
            if(hint){ hint.hidden = false; hint.textContent = "已送达，云暖总管会在 10 分钟内联系您。也可直接拨打：王先生 132 0888 8618。"; hint.classList.remove("is-warn"); hint.classList.add("is-ok"); }
          });
        });
      }
    }

    pickTags.addEventListener("click", function(e){
      var btn = e.target.closest(".tag-btn"); if(!btn) return;
      var id = btn.getAttribute("data-id");
      if(picks[id]){
        delete picks[id]; btn.classList.remove("is-on"); btn.setAttribute("aria-pressed","false");
        delete xianPicks[id];
      } else {
        picks[id] = true; btn.classList.add("is-on"); btn.setAttribute("aria-pressed","true");
      }
      renderXianPanel();
      updateLive();
    });
    // 区县面板：点击chips选/取消区县
    if(xianPanel){
      xianPanel.addEventListener("click", function(e){
        var chip = e.target.closest(".xian-chip"); if(!chip) return;
        var sid = chip.getAttribute("data-sid"), xn = chip.getAttribute("data-xian");
        if(!xianPicks[sid]) xianPicks[sid] = {};
        if(xianPicks[sid][xn]){ delete xianPicks[sid][xn]; chip.classList.remove("is-on"); }
        else { xianPicks[sid][xn] = true; chip.classList.add("is-on"); }
        updateLive();
      });
    }
    function renderXianPanel(){
      if(!xianPanel) return;
      var ids = Object.keys(picks);
      if(!ids.length){ xianPanel.style.display="none"; xianPanel.innerHTML=""; return; }
      // 合并所有选中州的区县
      var html = '<p style="margin:.2rem 0 .6rem;font-size:var(--fs-xs);color:var(--moss);">选了州，可以再点具体区县（不选就是整个州）：</p>';
      ids.forEach(function(sid){
        var sname = STATE_META[sid][0];
        var xians = (typeof XIAN_DATA!=="undefined" && XIAN_DATA[sname]) || [];
        if(!xians.length) return;
        html += '<div style="margin-bottom:.5rem;"><b style="color:var(--moss-deep);font-size:var(--fs-sm);">'+sname+'：</b> ';
        xians.forEach(function(x){
          var on = (xianPicks[sid] && xianPicks[sid][x.name]) ? " is-on" : "";
          html += '<button type="button" class="tag-btn xian-chip'+on+'" data-sid="'+sid+'" data-xian="'+x.name+'" style="padding:.25rem .6rem;font-size:var(--fs-xs);margin:.15rem;" title="'+x.full+'">'+x.name+'</button>';
        });
        html += '</div>';
      });
      xianPanel.innerHTML = html;
      xianPanel.style.display = "block";
    }
    var liveBox = $("#composer-live");
    function updateLive(){
      if(!liveBox) return;
      var ids = Object.keys(picks);
      if(!ids.length){
        liveBox.innerHTML = '选几个想去的地方，每地住几天，实时算给你看。';
        return;
      }
      var per = parseInt(dur,10), total = ids.length*per;
      var names = ids.map(function(id){
        var sname = STATE_META[id][0];
        var xs = xianPicks[id] ? Object.keys(xianPicks[id]) : [];
        return xs.length ? sname+"（"+xs.join("、")+"）" : sname;
      }).join("、");
      liveBox.innerHTML = '已选 <b style="color:var(--earthen-deep);">'+ids.length+'</b> 个地方（'+names+'）· 每地 <b style="color:var(--earthen-deep);">'+per+'</b> 天 · 全程约 <b style="color:var(--earthen-deep);">'+total+'</b> 天';
    }
    if(durTags){
      durTags.addEventListener("click", function(e){
        var btn = e.target.closest(".tag-btn"); if(!btn || !btn.getAttribute("data-dur")) return;
        dur = btn.getAttribute("data-dur");
        $$(".tag-btn", durTags).forEach(function(b){ b.classList.toggle("is-on", b === btn); });
        updateLive();
      });
    }
    if(stayTags){
      stayTags.addEventListener("click", function(e){
        var btn = e.target.closest(".tag-btn"); if(!btn || !btn.getAttribute("data-stay")) return;
        stay = btn.getAttribute("data-stay");
        $$(".tag-btn", stayTags).forEach(function(b){ b.classList.toggle("is-on", b === btn); b.setAttribute("aria-pressed", b === btn ? "true":"false"); });
      });
    }
    function bindMulti(container, store){
      if(!container) return;
      container.addEventListener("click", function(e){
        var btn = e.target.closest(".tag-btn"); if(!btn) return;
        var key = btn.getAttribute("data-exp") || btn.getAttribute("data-svc"); if(!key) return;
        if(store[key]){ delete store[key]; btn.classList.remove("is-on"); btn.setAttribute("aria-pressed","false"); }
        else { store[key] = true; btn.classList.add("is-on"); btn.setAttribute("aria-pressed","true"); }
      });
    }
    bindMulti(expTags, exps); bindMulti(svcTags, svcs);
    if(generateBtn){
      generateBtn.addEventListener("click", function(){
        var label = generateBtn.textContent;
        generateBtn.disabled = true;
        generateBtn.textContent = "正在生成方案…";
        renderPlan();
        setTimeout(function(){
          generateBtn.disabled = false;
          generateBtn.textContent = label;
          var anchor = resultBox ? resultBox.querySelector(".pd2-note") : null;
          if(anchor && anchor.scrollIntoView) anchor.scrollIntoView({behavior:"smooth", block:"start"});
        }, 280);
      });
    }
    if(startInp){ startInp.addEventListener("change", function(){ if(resultBox.classList.contains("is-show")) renderPlan(); }); }
    var clearBtn = $("#composer-clear");
    if(clearBtn){
      clearBtn.addEventListener("click", function(){
        picks = {}; xianPicks = {}; exps = {}; svcs = {}; stay = "民宿（一室一厅一厨一卫）";
        $$(".tag-btn", pickTags).forEach(function(b){ b.classList.remove("is-on"); b.setAttribute("aria-pressed","false"); });
        $$(".tag-btn", expTags).forEach(function(b){ b.classList.remove("is-on"); b.setAttribute("aria-pressed","false"); });
        $$(".tag-btn", svcTags).forEach(function(b){ b.classList.remove("is-on"); b.setAttribute("aria-pressed","false"); });
        if(xianPanel){ xianPanel.style.display="none"; xianPanel.innerHTML=""; }
        updateLive();
        renderPlan();
      });
    }
  }

  /* ---------- 联系 · 表单提交反馈 ---------- */
  var form = $("#contact-form");
  if(form){
    form.addEventListener("submit", function(e){
      e.preventDefault();
      var name = ($("#f-name") || {}).value || "";
      var contact = ($("#f-contact") || {}).value || "";
      if(!name.trim() || !contact.trim()) return;
      var btn = form.querySelector("button[type=submit]");
      if(btn){ btn.disabled = true; btn.textContent = "发送中…"; }
      var kind = ($("#f-kind") || {}).value || "";
      var count = ($("#f-count") || {}).value || "";
      var date = ($("#f-date") || {}).value || "";
      var need = ($("#f-need") || {}).value || "";
      var more = ($("#f-more") || {}).value || "";
      var lines = [
        "称呼：" + name,
        "联系方式：" + contact
      ];
      if(kind) lines.push("意向住法：" + kind);
      if(count) lines.push("出行人数：" + count);
      if(date) lines.push("意向日期：" + date);
      if(need) lines.push("特殊需求：" + need);
      if(more) lines.push("想过的日子：" + more);
      sendFeishu("新留言（联系页）", lines).then(function(){
        var sent = $("#form-sent");
        if(sent){ sent.classList.add("is-show"); }
        if(btn){ btn.textContent = "已提交"; }
        try{ form.reset(); }catch(_){}
      });
    });
  }
})();

/* Hero 背景轮播 */
(function(){
  var slides = document.querySelectorAll('.hero-carousel .hero-media');
  if(slides.length < 2) return;
  var idx = 0;
  setInterval(function(){
    slides[idx].classList.remove('is-active');
    idx = (idx + 1) % slides.length;
    slides[idx].classList.add('is-active');
  }, 4500);
})();


/* way-card 图片轮播（淡入淡出，每张4秒） */
(function(){
  document.querySelectorAll('[data-carousel]').forEach(function(car){
    var imgs = car.querySelectorAll('.car-track img');
    if(imgs.length < 2) return;
    var i = 0;
    setInterval(function(){
      imgs[i].classList.remove('is-active');
      i = (i + 1) % imgs.length;
      imgs[i].classList.add('is-active');
    }, 4000);
  });
})();

/* ============ 滚动 Reveal ============ */
(function(){
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(e.isIntersecting){
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal, .reveal-group').forEach(function(el){
    io.observe(el);
  });
})();

/* ============ 数字滚动（CountUp） ============ */
(function(){
  // 找到所有包含数字的.temp/.desc里的数字，或者[data-count]属性
  // 简单实现：对.state-card里的温度数字做count-up
  function countUp(el){
    var text = el.textContent;
    // 匹配数字（含小数）
    var nums = text.match(/[\d.]+/g);
    if(!nums) return;
    var replacements = [];
    var idx = 0;
    var newText = text.replace(/[\d.]+/g, function(m){
      replacements.push(parseFloat(m));
      return '__' + (idx++) + '__';
    });
    var dur = 1200;
    var start = null;
    function step(ts){
      if(!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1-p, 3);
      var cur = newText.replace(/__(\d+)__/g, function(_, i){
        var v = replacements[parseInt(i)];
        return (v * eased).toFixed(v % 1 === 0 ? 0 : 1);
      });
      el.textContent = cur;
      if(p < 1) requestAnimationFrame(step);
      else el.textContent = text;
    }
    requestAnimationFrame(step);
  }
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(e.isIntersecting){
        countUp(e.target);
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.3 });
  // 对.state-card里的.temp做count-up
  document.querySelectorAll('.state-card .temp, .food-card .v').forEach(function(el){
    io.observe(el);
  });
})();
