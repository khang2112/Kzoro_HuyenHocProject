/* Kzoro Tử Vi engine. Source conventions and limitations are documented in docs/METHODS.md.
   All coordinates run on Địa Chi indices 0=Tý ... 11=Hợi; years are lunar years. */
(function (root) {
  'use strict';
  const CHI = ['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
  const CAN = ['Giáp','Ất','Bính','Đinh','Mậu','Kỷ','Canh','Tân','Nhâm','Quý'];
  const HANH = ['Thủy','Thổ','Mộc','Mộc','Thổ','Hỏa','Hỏa','Thổ','Kim','Kim','Thổ','Thủy'];
  const CUNG = ['Mệnh','Phụ Mẫu','Phúc Đức','Điền Trạch','Quan Lộc','Nô Bộc','Thiên Di','Tật Ách','Tài Bạch','Tử Tức','Phu Thê','Huynh Đệ'];
  const THAI_TUE = ['Thái Tuế','Thiếu Dương','Tang Môn','Thiếu Âm','Quan Phù','Tử Phù','Tuế Phá','Long Đức','Bạch Hổ','Phúc Đức','Điếu Khách','Trực Phù'];
  const BAC_SI = ['Bác Sĩ','Lực Sĩ','Thanh Long','Tiểu Hao','Tướng Quân','Tấu Thư','Phi Liêm','Hỷ Thần','Bệnh Phù','Đại Hao','Phục Binh','Quan Phủ'];
  const TRANG_SINH = ['Tràng Sinh','Mộc Dục','Quan Đới','Lâm Quan','Đế Vượng','Suy','Bệnh','Tử','Mộ','Tuyệt','Thai','Dưỡng'];
  const NAP_AM = [
    {starts:[0,6],elements:['Kim','Hỏa','Mộc','Thổ','Kim'],names:['Ngân','Đăng','Giá','Bích','Câu']},
    {starts:[4,10],elements:['Hỏa','Thủy','Thổ','Kim','Mộc'],names:['Yên','Mãn','Tự','Chung','Lâu']},
    {starts:[2,8],elements:['Thủy','Thổ','Hỏa','Mộc','Thủy'],names:['Hãn','Địa','Thiêu','Sài','Thấp']}
  ];
  const CUCS = {'Thủy':2,'Mộc':3,'Kim':4,'Thổ':5,'Hỏa':6};
  const STEM_START = [2,4,6,8,0,2,4,6,8,0]; // can tháng Dần theo năm
  // Miếu/Vượng/Đắc/Bình/Hãm per the provided Tử Vi thực hành, phần II (PDF p.24–52).
  // Empty positions mean the source does not confidently categorize them; no guess is made.
  const BRIGHTNESS_TABLE = {
    'Tử Vi': {M:[0,2,6,8], V:[4,10], D:[1,7], B:[3,5,9,11]},
    'Thiên Cơ': {M:[0,6], V:[3,9], D:[2,8], B:[4,5,10,11], H:[1,7]},
    'Thái Dương': {M:[3], V:[2,4,5,6], B:[9], H:[0,1,10,11]},
    'Vũ Khúc': {M:[1,4,7,10], D:[3,9]},
    'Thiên Đồng': {M:[5,11], V:[0,8], D:[2], B:[3,4,9,10], H:[1,6,7]},
    'Liêm Trinh': {M:[0,2,6,8], V:[1,4,7,10], H:[3,5,9,11]},
    'Thiên Phủ': {M:[1,3,4,7,10], V:[0,6], D:[2,5,8,9,11]},
    'Thái Âm': {M:[0,1,11], V:[9,10], D:[7,8], H:[2,3,4,5,6]},
    'Tham Lang': {M:[1,4,7,10], D:[2,8], B:[0,6], H:[3,5,9,11]},
    'Cự Môn': {M:[3,9], V:[0,2,6], D:[8,11], H:[1,4,5,7,10]},
    'Thiên Tướng': {M:[2,8], V:[0,4,6,10], D:[1,5,7,11], H:[3,9]},
    'Thiên Lương': {M:[4,6,10], V:[0,2,3,8], D:[1,7], H:[5,9,11]},
    'Thất Sát': {M:[0,2,6,8], V:[5,11], D:[1,7], H:[3,4,9,10]},
    'Phá Quân': {M:[0,6], V:[1,7], D:[4,10], B:[5,11], H:[2,3,8,9]}
  };
  const BRIGHTNESS_NAMES = {M:'Miếu',V:'Vượng',D:'Đắc',B:'Bình',H:'Hãm'};
  function brightnessOf(name,pos){
    const row=BRIGHTNESS_TABLE[name];
    if(!row)return null;
    for(const [rank,positions] of Object.entries(row))if(positions.includes(pos))return {rank,label:BRIGHTNESS_NAMES[rank]};
    return null;
  }
  const mod = (v,n) => ((v%n)+n)%n;
  const canYear = y => mod(y-4,10);
  const chiYear = y => mod(y-4,12);
  const yearName = y => `${CAN[canYear(y)]} ${CHI[chiYear(y)]}`;

  function napAm(can,chi){
    const start = mod(chi-can,12); // starting chi of the related Giáp decade
    const row = NAP_AM.find(r=>r.starts.includes(start));
    if(!row) throw new Error('Không xác định được nạp âm');
    const slot = Math.floor(mod(chi-start,12)/2);
    return {element:row.elements[slot],syllable:row.names[slot]};
  }
  function getCuc(menh,year){
    const stem = mod(STEM_START[canYear(year)]+mod(menh-2,12),10);
    const na=napAm(stem,menh);
    return {...na,stem,number:CUCS[na.element],name:`${na.element} ${['','', 'Nhị','Tam','Tứ','Ngũ','Lục'][CUCS[na.element]]} Cục`};
  }
  function getTuViPos(day,cucNumber){
    const q=Math.ceil(day/cucNumber);
    const offset=q*cucNumber-day;
    return mod(2+q-1+(offset%2===0?offset:-offset),12);
  }
  function buildChart({day,month,year,hour,gender='female',isLeap=false,viewYear=2026}){
    const asInt = v => Number.isInteger(Number(v)) ? Number(v) : NaN;
    day=asInt(day); month=asInt(month); year=asInt(year); hour=asInt(hour); viewYear=asInt(viewYear);
    if(!(day>=1&&day<=30&&month>=1&&month<=12&&year>=1900&&year<=2100&&hour>=0&&hour<12&&viewYear>=1900&&viewYear<=2100))throw new Error('Ngày, tháng, năm hoặc giờ sinh không hợp lệ');
    if(!['female','male'].includes(gender))throw new Error('Vui lòng chọn giới tính để tính chiều đại hạn');
    if(viewYear<year)throw new Error('Năm xem hạn không được trước năm sinh âm lịch');
    const menh=mod(2+month-1-hour,12);
    const than=mod(2+month-1+hour,12);
    const yearStem=canYear(year),yearBranch=chiYear(year);
    const cuc=getCuc(menh,year);
    const tuvi=getTuViPos(day,cuc.number);
    const phu=mod(4-tuvi,12);
    const isDuong=yearStem%2===0;
    const forward=(isDuong&&gender==='male')||(!isDuong&&gender==='female');
    const direction=forward?1:-1;
    const palaces=Array.from({length:12},(_,idx)=>({idx,chi:CHI[idx],element:HANH[idx],name:CUNG[mod(idx-menh,12)],stars:[],decade:null,minorYear:null}));
    const stars=[];
    const starPos=new Map();
    function add(name,pos,group='aux',detail=''){
      const p=mod(pos,12);
      const star={name,pos:p,group,detail,brightness:group==='main'?brightnessOf(name,p):null};
      stars.push(star); palaces[p].stars.push(star);
      if(!starPos.has(name))starPos.set(name,p);
      return p;
    }
    const get = n=>starPos.get(n);
    const north=[['Tử Vi',0],['Thiên Cơ',-1],['Thái Dương',-3],['Vũ Khúc',-4],['Thiên Đồng',-5],['Liêm Trinh',-8]];
    const south=[['Thiên Phủ',0],['Thái Âm',1],['Tham Lang',2],['Cự Môn',3],['Thiên Tướng',4],['Thiên Lương',5],['Thất Sát',6],['Phá Quân',10]];
    north.forEach(([n,d])=>add(n,tuvi+d,'main'));
    south.forEach(([n,d])=>add(n,phu+d,'main'));

    const locTon=[2,3,5,6,5,6,8,9,11,0][yearStem];
    add('Lộc Tồn',locTon);add('Kình Dương',locTon+1);add('Đà La',locTon-1);
    const khoiViet=[[1,7],[0,8],[11,9],[11,9],[1,7],[0,8],[6,2],[6,2],[3,5],[3,5]][yearStem];
    add('Thiên Khôi',khoiViet[0]);add('Thiên Việt',khoiViet[1]);
    const tru =[[9,5],[10,6],[7,0],[4,5],[5,6],[6,8],[8,2],[3,6],[11,9],[2,10]][yearStem];
    add('Lưu Hà',tru[0]);add('Thiên Trù',tru[1]);
    add('Quốc Ấn',locTon+9); add('Đường Phù',locTon-8);

    const m=month-1,h=hour,d=day-1;
    add('Tả Phụ',4+m);add('Hữu Bật',10-m);
    add('Văn Xương',10-h);add('Văn Khúc',4+h);
    add('Thiên Hình',9+m);add('Thiên Diêu',1+m);add('Thiên Y',1+m);
    add('Thiên Khố',2-m);add('Thiên Giải',8+m);add('Địa Giải',7+m);
    add('Địa Kiếp',11+h);add('Địa Không',11-h);
    add('Ân Quang',get('Văn Xương')+d-1);
    add('Thiên Quý',get('Văn Khúc')-d+1);
    add('Thai Phụ',get('Văn Khúc')+1);add('Phong Cáo',get('Văn Khúc')-1);
    add('Tam Thai',get('Tả Phụ')+d);add('Bát Tọa',get('Hữu Bật')-d);

    add('Thái Tuế',yearBranch,'cycle');
    THAI_TUE.slice(1).forEach((n,i)=>add(n,yearBranch+i+1,'cycle'));
    BAC_SI.forEach((n,i)=>add(n,locTon+i*direction,'cycle'));
    const trangSinhStart={Thủy:8,Thổ:8,Mộc:11,Kim:5,Hỏa:2}[cuc.element];
    TRANG_SINH.forEach((n,i)=>add(n,trangSinhStart+i*direction,'life'));
    add('Thiên Không',yearBranch+1);
    add('Long Trì',4+yearBranch);add('Phượng Các',10-yearBranch);add('Giải Thần',10-yearBranch);
    add('Hồng Loan',3-yearBranch);add('Thiên Hỷ',get('Hồng Loan')+6);
    add('Thiên Đức',9+yearBranch);add('Nguyệt Đức',5+yearBranch);
    add('Thiên Khốc',6-yearBranch);add('Thiên Hư',6+yearBranch);
    const inGroup = g=>g.includes(yearBranch);
    let daoHoa,hoaCai,thienMa,coThan,quaTu,hoaStart,linhStart;
    if(inGroup([2,6,10])){daoHoa=3;hoaCai=10;thienMa=8;hoaStart=1;linhStart=3;}
    else if(inGroup([8,0,4])){daoHoa=9;hoaCai=4;thienMa=2;hoaStart=2;linhStart=10;}
    else if(inGroup([5,9,1])){daoHoa=6;hoaCai=1;thienMa=11;hoaStart=3;linhStart=10;}
    else{daoHoa=0;hoaCai=7;thienMa=5;hoaStart=9;linhStart=10;}
    add('Đào Hoa',daoHoa);add('Hoa Cái',hoaCai);add('Thiên Mã',thienMa);
    if(inGroup([2,3,4])){coThan=5;quaTu=1;}
    else if(inGroup([5,6,7])){coThan=8;quaTu=4;}
    else if(inGroup([8,9,10])){coThan=11;quaTu=7;}
    else{coThan=2;quaTu=10;}
    add('Cô Thần',coThan);add('Quả Tú',quaTu);
    const gap=direction;
    add('Hỏa Tinh',hoaStart+gap*h);add('Linh Tinh',linhStart-gap*h);
    add('Thiên Thương',mod(menh+5,12));add('Thiên Sứ',mod(menh+7,12));
    // Các sao bổ sung từ PDF p.17–21.
    const quanPhuc=[[7,9],[4,8],[5,0],[2,11],[3,3],[9,2],[11,6],[9,5],[10,6],[6,5]][yearStem];
    add('Thiên Quan',quanPhuc[0]);add('Thiên Phúc',quanPhuc[1]);
    add('Thiên Tài',menh+yearBranch);add('Thiên Thọ',than+yearBranch);
    const phaToai=[0,3,6,9].includes(yearBranch)?5:[2,5,8,11].includes(yearBranch)?9:1;
    add('Phá Toái',phaToai);
    add('Kiếp Sát',inGroup([2,6,10])?11:inGroup([8,0,4])?5:inGroup([5,9,1])?2:8);
    add('Lưu Tù',inGroup([2,6,10])?6:inGroup([8,0,4])?0:inGroup([5,9,1])?1:3);
    add('Văn Tinh Lưu Niên', [5,6,8,9,8,9,11,0,2,3][yearStem]);
    add('Đẩu Quân',yearBranch-(month-1)+hour);


    const trietPairs=[[8,9],[6,7],[4,5],[2,3],[0,1],[8,9],[6,7],[4,5],[2,3],[0,1]];
    const triet=trietPairs[yearStem];
    triet.forEach(p=>add('Triệt',p,'void'));
    const lucGiapStart=mod(yearBranch-yearStem,12);
    const tuan=[mod(lucGiapStart-2,12),mod(lucGiapStart-1,12)];
    tuan.forEach(p=>add('Tuần',p,'void'));

    const tuHoa=[
      ['Liêm Trinh','Phá Quân','Vũ Khúc','Thái Dương'],
      ['Thiên Cơ','Thiên Lương','Tử Vi','Thái Âm'],
      ['Thiên Đồng','Thiên Cơ','Văn Xương','Liêm Trinh'],
      ['Thái Âm','Thiên Đồng','Thiên Cơ','Cự Môn'],
      ['Tham Lang','Thái Âm','Hữu Bật','Thiên Cơ'],
      ['Vũ Khúc','Tham Lang','Thiên Lương','Văn Khúc'],
      ['Thái Dương','Vũ Khúc','Thiên Đồng','Thái Âm'],
      ['Vũ Khúc','Thái Dương','Văn Khúc','Văn Xương'],
      ['Thiên Lương','Tử Vi','Thiên Phủ','Vũ Khúc'],
      ['Phá Quân','Cự Môn','Thái Âm','Tham Lang']
    ][yearStem];
    ['Hóa Lộc','Hóa Quyền','Hóa Khoa','Hóa Kỵ'].forEach((n,i)=>add(n,get(tuHoa[i]),'hoa',`Theo ${tuHoa[i]}`));

    // Những sao lưu niên căn bản theo Can/Chi của năm đang xem.
    // Lưu Thái Tuế đặt theo Chi năm xem. Lưu Lộc Tồn theo Can năm xem.
    // Lưu Tứ Hóa lấy tổ hợp Tứ Hóa từ Can năm xem và vị trí sao gốc.
    // Phương pháp lưu niên thay đổi giữa truyền phái: biểu thị riêng, không đánh đồng sao natal.
    const viewStem=canYear(viewYear), viewBranch=chiYear(viewYear);
    add('Lưu Thái Tuế',viewBranch,'year');
    const yearlyLocTon=[2,3,5,6,5,6,8,9,11,0][viewStem];
    add('Lưu Lộc Tồn',yearlyLocTon,'year');
    add('Lưu Kình Dương',yearlyLocTon+1,'year');
    add('Lưu Đà La',yearlyLocTon-1,'year');
    const yearHorse=[2,11,8,5,2,11,8,5,2,11,8,5][viewBranch];
    add('Lưu Thiên Mã',yearHorse,'year');
    const yearlyHoa=[
      ['Liêm Trinh','Phá Quân','Vũ Khúc','Thái Dương'],
      ['Thiên Cơ','Thiên Lương','Tử Vi','Thái Âm'],
      ['Thiên Đồng','Thiên Cơ','Văn Xương','Liêm Trinh'],
      ['Thái Âm','Thiên Đồng','Thiên Cơ','Cự Môn'],
      ['Tham Lang','Thái Âm','Hữu Bật','Thiên Cơ'],
      ['Vũ Khúc','Tham Lang','Thiên Lương','Văn Khúc'],
      ['Thái Dương','Vũ Khúc','Thiên Đồng','Thái Âm'],
      ['Vũ Khúc','Thái Dương','Văn Khúc','Văn Xương'],
      ['Thiên Lương','Tử Vi','Thiên Phủ','Vũ Khúc'],
      ['Phá Quân','Cự Môn','Thái Âm','Tham Lang']
    ][viewStem];
    ['Lưu Hóa Lộc','Lưu Hóa Quyền','Lưu Hóa Khoa','Lưu Hóa Kỵ'].forEach((name,i)=>add(name,get(yearlyHoa[i]),'year',`Theo ${yearlyHoa[i]} · Can ${CAN[viewStem]}`));
    const decade=[];
    for(let i=0;i<12;i++){
      const pos=mod(menh+direction*i,12);
      const startAge=cuc.number+i*10;
      palaces[pos].decade={startAge,endAge:startAge+9,index:i};
      decade.push({pos,startAge,endAge:startAge+9});
    }
    const tiStart = inGroup([2,6,10])?4:inGroup([8,0,4])?10:inGroup([5,9,1])?7:1;
    const tiDir=gender==='male'?1:-1;
    const minor=[];
    const age=viewYear-year+1;
    for(let i=0;i<12;i++){
      const pos=mod(tiStart+i*tiDir,12);
      palaces[pos].minorYear=year+i;
      minor.push({pos,year:year+i});
    }
    const minorPos=mod(tiStart+mod(age-1,12)*tiDir,12);
    const major=decade.find(item=>age>=item.startAge && age<=item.endAge)||null;
    const currentPalace=CUNG[mod(minorPos-menh,12)];
    return {day,month,year,hour,gender,isLeap,viewYear,menh,than,cuc,tuvi,phu,yearName:yearName(year),na:napAm(yearStem,yearBranch),stars,palaces,major,decade,minor,minorPos,currentPalace,age,isDuong,forward,tuan,triet,thanCu:CUNG[mod(than-menh,12)]};
  }

  // Hồ Ngọc Đức calendar algorithms (astronomical new-moon & solar longitude), GMT+7.
  const PI=Math.PI;
  const INT=Math.floor;
  function jdFromDate(dd,mm,yy){const a=INT((14-mm)/12),y=yy+4800-a,m=mm+12*a-3; return dd+INT((153*m+2)/5)+365*y+INT(y/4)-INT(y/100)+INT(y/400)-32045;}
  function jdToDate(jd){let a=jd+32044,b=INT((4*a+3)/146097),c=a-INT(b*146097/4),d=INT((4*c+3)/1461),e=c-INT(1461*d/4),m=INT((5*e+2)/153);return {day:e-INT((153*m+2)/5)+1,month:m+3-12*INT(m/10),year:b*100+d-4800+INT(m/10)};}
  function newMoon(k){const T=k/1236.85,T2=T*T,T3=T2*T;let jd1=2415020.75933+29.53058868*k+0.0001178*T2-0.000000155*T3;jd1+=0.00033*Math.sin((166.56+132.87*T-0.009173*T2)*PI/180);const M=(359.2242+29.10535608*k-0.0000333*T2-0.00000347*T3)*PI/180;const Mpr=(306.0253+385.81691806*k+0.0107306*T2+0.00001236*T3)*PI/180;const F=(21.2964+390.67050646*k-0.0016528*T2-0.00000239*T3)*PI/180;let C1=(0.1734-0.000393*T)*Math.sin(M)+0.0021*Math.sin(2*M)-0.4068*Math.sin(Mpr)+0.0161*Math.sin(2*Mpr)-0.0004*Math.sin(3*Mpr)+0.0104*Math.sin(2*F)-0.0051*Math.sin(M+Mpr)-0.0074*Math.sin(M-Mpr)+0.0004*Math.sin(2*F+M)-0.0004*Math.sin(2*F-M)-0.0006*Math.sin(2*F+Mpr)+0.0010*Math.sin(2*F-Mpr)+0.0005*Math.sin(2*Mpr+M);let deltaT;if(T< -11){deltaT=0.001+0.000839*T+0.0002261*T2-0.00000845*T3-0.000000081*T*T3;}else{deltaT=-0.000278+0.000265*T+0.000262*T2;}return jd1+C1-deltaT;}
  function getNewMoonDay(k,tz){return INT(newMoon(k)+0.5+tz/24);}
  function sunLongitude(jdn){const T=(jdn-2451545.0)/36525,T2=T*T;const dr=PI/180;const M=357.52910+35999.05030*T-0.0001559*T2-0.00000048*T*T2;const L0=280.46645+36000.76983*T+0.0003032*T2;let DL=(1.914600-0.004817*T-0.000014*T2)*Math.sin(dr*M)+(0.019993-0.000101*T)*Math.sin(dr*2*M)+0.000290*Math.sin(dr*3*M);let L=(L0+DL)*dr;L-=PI*2*INT(L/(PI*2));return L;}
  function getSunLongitude(dayNumber,tz){return INT(sunLongitude(dayNumber-0.5-tz/24)/PI*6);}
  function getLunarMonth11(yy,tz){const off=jdFromDate(31,12,yy)-2415021,k=INT(off/29.530588853);let nm=getNewMoonDay(k,tz);if(getSunLongitude(nm,tz)>=9)nm=getNewMoonDay(k-1,tz);return nm;}
  function getLeapMonthOffset(a11,tz){const k=INT((a11-2415021.076998695)/29.530588853+0.5);let last=0,i=1,arc=getSunLongitude(getNewMoonDay(k+i,tz),tz);do{last=arc;i++;arc=getSunLongitude(getNewMoonDay(k+i,tz),tz);}while(arc!==last&&i<14);return i-1;}
  function solarToLunar(day,month,year,tz=7){
    const dayNumber=jdFromDate(day,month,year),k=INT((dayNumber-2415021.076998695)/29.530588853);let monthStart=getNewMoonDay(k+1,tz);if(monthStart>dayNumber)monthStart=getNewMoonDay(k,tz);let a11=getLunarMonth11(year,tz),b11=a11,lunarYear;if(a11>=monthStart){lunarYear=year;a11=getLunarMonth11(year-1,tz);}else{lunarYear=year+1;b11=getLunarMonth11(year+1,tz);}const lunarDay=dayNumber-monthStart+1;let diff=INT((monthStart-a11)/29);let lunarLeap=0,lunarMonth=diff+11;if(b11-a11>365){const leapMonthDiff=getLeapMonthOffset(a11,tz);if(diff>=leapMonthDiff){lunarMonth=diff+10;if(diff===leapMonthDiff)lunarLeap=1;}}
    if(lunarMonth>12)lunarMonth-=12;if(lunarMonth>=11&&diff<4)lunarYear--;
    return {day:lunarDay,month:lunarMonth,year:lunarYear,isLeap:Boolean(lunarLeap)};
  }
  function lunarToSolar(day,month,year,isLeap=false,tz=7){
    let a11,b11;if(month<11){a11=getLunarMonth11(year-1,tz);b11=getLunarMonth11(year,tz);}else{a11=getLunarMonth11(year,tz);b11=getLunarMonth11(year+1,tz);}
    let off=month-11;if(off<0)off+=12;
    if(b11-a11>365){const leapOff=getLeapMonthOffset(a11,tz);let leapMonth=leapOff-2;if(leapMonth<0)leapMonth+=12;if(isLeap&&month!==leapMonth)return null;if(isLeap||off>=leapOff)off++;}else if(isLeap)return null;
    const k=INT(0.5+(a11-2415021.076998695)/29.530588853),monthStart=getNewMoonDay(k+off,tz);
    const date=jdToDate(monthStart+day-1);
    return solarToLunar(date.day,date.month,date.year,tz).day===day&&solarToLunar(date.day,date.month,date.year,tz).month===month&&solarToLunar(date.day,date.month,date.year,tz).year===year&&solarToLunar(date.day,date.month,date.year,tz).isLeap===Boolean(isLeap)?date:null;
  }
  function chiHour(hour){return mod(Math.floor((Number(hour)+1)/2),12);}
  const api={CHI,CAN,HANH,CUNG,THAI_TUE,BAC_SI,TRANG_SINH,BRIGHTNESS_TABLE,brightnessOf,yearName,napAm,getCuc,getTuViPos,buildChart,solarToLunar,lunarToSolar,chiHour,mod};
  root.KzoroAstro=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
