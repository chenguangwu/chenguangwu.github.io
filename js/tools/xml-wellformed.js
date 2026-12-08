/* XML 良构性扫描器：不依赖 DOMParser 的错误文档形态，供 XML 校验/格式化共用。
   仅检查 XML 1.0 良构性（标签配对、单根、属性引号、实体、注释/CDATA/PI 闭合），
   不做 DTD/命名空间语义校验。返回 {ok, code, line, column, message}。 */
(function(){
  function pos(s, idx){
    var line=1,col=1;
    for(var i=0;i<idx && i<s.length;i++){ if(s.charAt(i)==='\n'){line++;col=1;} else col++; }
    return {line:line,column:col};
  }
  function mk(s,idx,code,zh,en){
    var p=pos(s,idx);
    return {ok:false,code:code,line:p.line,column:p.column,message:zh,messageEn:en};
  }
  function nameStart(c){ return /[A-Za-z_:]/.test(c); }
  function nameChar(c){ return /[A-Za-z0-9_.:-]/.test(c); }
  function entityOK(txt, custom){
    if(/^&#(?:\d+|x[0-9a-fA-F]+);$/.test(txt)) return true;
    var m=/^&([A-Za-z_][A-Za-z0-9_.:-]*);$/.exec(txt);
    if(!m) return false;
    if(/^(amp|lt|gt|quot|apos)$/.test(m[1])) return true;
    return !!(custom && custom[m[1]]);
  }
  window.tbXmlWellFormed=function(src){
    var s=String(src==null?'':src).replace(/^\uFEFF/,'');
    var i=0,n=s.length,stack=[],rootSeen=false,rootClosed=false,doctypeSeen=false,customEnts={};
    function readName(){
      var st=i;
      if(i>=n || !nameStart(s.charAt(i))) return '';
      i++;
      while(i<n && nameChar(s.charAt(i))) i++;
      return s.slice(st,i);
    }
    function skipWS(){ while(i<n && /\s/.test(s.charAt(i))) i++; }
    function scanText(){
      var st=i;
      while(i<n && s.charAt(i)!=='<'){
        if(s.charAt(i)==='&'){
          var semi=s.indexOf(';',i);
          if(semi<0 || semi-i>40) return mk(s,i,'ENTITY','实体引用缺少分号或过长','Unterminated entity reference');
          var ent=s.slice(i,semi+1);
          if(!entityOK(ent,customEnts)) return mk(s,i,'ENTITY','非法实体引用 '+ent,'Invalid entity reference '+ent);
          i=semi+1; continue;
        }
        if(s.slice(i,i+3)===']]>') return mk(s,i,'CDATA_TEXT','文本中不能出现 ]]>','"]]>" is not allowed in text');
        i++;
      }
      var txt=s.slice(st,i);
      if(txt){
        if(!rootSeen && /\S/.test(txt)) return mk(s,st,'TEXT_BEFORE','根元素之前只能有空白、注释、处理指令或 DOCTYPE','Only whitespace, comments, PIs or DOCTYPE are allowed before the root element');
        if(rootClosed && /\S/.test(txt)) return mk(s,st,'TEXT_AFTER','根元素之后只能有空白、注释或处理指令','Only whitespace, comments or PIs are allowed after the root element');
      }
      return null;
    }
    while(i<n){
      if(s.charAt(i)!=='<'){ var te=scanText(); if(te) return te; continue; }
      if(s.slice(i,i+4)==='<!--'){
        var ce=s.indexOf('-->',i+4);
        if(ce<0) return mk(s,i,'COMMENT','注释未闭合','Unclosed comment');
        if(/--/.test(s.slice(i+4,ce))) return mk(s,i,'COMMENT','注释内容不能包含 --','Comment content cannot contain "--"');
        i=ce+3; continue;
      }
      if(s.slice(i,i+9)==='<![CDATA['){
        if(!rootSeen || rootClosed) return mk(s,i,'CDATA_OUT','CDATA 只能出现在根元素内部','CDATA is only allowed inside the root element');
        var de=s.indexOf(']]>',i+9);
        if(de<0) return mk(s,i,'CDATA','CDATA 未闭合','Unclosed CDATA section');
        i=de+3; continue;
      }
      if(s.slice(i,i+2)==='<?'){
        var pe=s.indexOf('?>',i+2);
        if(pe<0) return mk(s,i,'PI','处理指令未闭合','Unclosed processing instruction');
        i=pe+2; continue;
      }
      if(s.slice(i,i+9).toUpperCase()==='<!DOCTYPE'){
        if(rootSeen || doctypeSeen) return mk(s,i,'DOCTYPE','DOCTYPE 只能出现在根元素之前且只能一次','DOCTYPE must appear once before the root element');
        doctypeSeen=true;
        var depth=0,j=i+9;
        for(;j<n;j++){
          var ch=s.charAt(j);
          if(ch==='[') depth++;
          else if(ch===']') depth=Math.max(0,depth-1);
          else if(ch==='>' && depth===0){ j++; break; }
        }
        if(j>n || s.charAt(j-1)!=='>') return mk(s,i,'DOCTYPE','DOCTYPE 未闭合','Unclosed DOCTYPE');
        var dt=s.slice(i,j), re=/<!ENTITY\s+([A-Za-z_][A-Za-z0-9_.:-]*)/g, em;
        while((em=re.exec(dt))) customEnts[em[1]]=true;
        i=j; continue;
      }
      if(s.charAt(i+1)==='/'){
        i+=2; var cn=readName(); if(!cn) return mk(s,i,'NAME','结束标签缺少名称','Missing name in end tag');
        skipWS();
        if(s.charAt(i)!=='>') return mk(s,i,'CLOSE_EXTRA','结束标签只能包含名称','End tag must contain only the name');
        i++;
        if(!stack.length) return mk(s,i,'CLOSE_MISMATCH','多余的结束标签 </'+cn+'>','Unexpected end tag </'+cn+'>');
        var top=stack.pop();
        if(top!==cn) return mk(s,i,'CLOSE_MISMATCH','结束标签 </'+cn+'> 与开始标签 <'+top+'> 不匹配','End tag </'+cn+'> does not match start tag <'+top+'>');
        if(!stack.length) rootClosed=true;
        continue;
      }
      i++; var on=readName(); if(!on) return mk(s,i,'NAME','开始标签缺少名称','Missing name in start tag');
      if(!rootSeen && stack.length===0) rootSeen=true;
      if(rootClosed) return mk(s,i,'TEXT_AFTER','根元素之后不能再有元素','No element is allowed after the root element');
      var attrs={},selfClose=false;
      while(true){
        skipWS();
        if(i>=n) return mk(s,i,'OPEN','开始标签未闭合 <'+on+'>','Unclosed start tag <'+on+'>');
        if(s.charAt(i)==='>'){ i++; break; }
        if(s.slice(i,i+2)==='/ >') return mk(s,i,'OPEN','自闭合标签不能有空格','Invalid self-closing tag');
        if(s.slice(i,i+2)==='/>'){ selfClose=true; i+=2; break; }
        var an=readName(); if(!an) return mk(s,i,'ATTR_NAME','属性缺少名称','Missing attribute name');
        if(Object.prototype.hasOwnProperty.call(attrs,an)) return mk(s,i,'ATTR_DUP','属性 '+an+' 重复','Duplicate attribute '+an);
        skipWS();
        if(s.charAt(i)!=='=') return mk(s,i,'ATTR_EQ','属性 '+an+' 缺少等号','Attribute '+an+' is missing "="');
        i++; skipWS();
        var q=s.charAt(i);
        if(q!=='"' && q!=="'") return mk(s,i,'ATTR_QUOTE','属性 '+an+' 的值必须加引号','Attribute '+an+' value must be quoted');
        i++; var vs=i;
        while(i<n && s.charAt(i)!==q){
          if(s.charAt(i)==='<') return mk(s,i,'ATTR_LT','属性值不能包含 <','Attribute value cannot contain "<"');
          if(s.charAt(i)==='&'){
            var es=s.indexOf(';',i);
            if(es<0 || es-i>40 || !entityOK(s.slice(i,es+1),customEnts)) return mk(s,i,'ENTITY','属性值中有非法实体引用','Invalid entity reference in attribute value');
            i=es+1; continue;
          }
          i++;
        }
        if(i>=n) return mk(s,i,'ATTR_QUOTE','属性 '+an+' 的引号未闭合','Unclosed quote in attribute '+an);
        i++; attrs[an]=s.slice(vs,i-1);
      }
      if(!selfClose) stack.push(on); else if(stack.length===0) rootClosed=true;
    }
    if(stack.length) return mk(s,n,'OPEN','标签 <'+stack[stack.length-1]+'> 未闭合','Tag <'+stack[stack.length-1]+'> is not closed');
    if(!rootSeen) return mk(s,0,'NO_ROOT','没有根元素','No root element');
    return {ok:true,code:'OK',line:1,column:1,message:'',messageEn:''};
  };
  window.tbXmlMessage=function(wf,en){
    if(!wf || wf.ok) return '';
    var base=en?wf.messageEn:wf.message;
    var loc = en ? (' (line ' + wf.line + ', column ' + wf.column + ')') : ('（第 ' + wf.line + ' 行，第 ' + wf.column + ' 列）');
    return base+loc;
  };
})();
