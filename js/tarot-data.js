(function(root){
'use strict';
const MAJORS=[
 ['The Fool','New beginnings','Khởi đầu mới, sự tò mò và lòng tin vào hành trình của bạn.','Cẩn trọng với quyết định thiếu chuẩn bị hoặc nỗi sợ bước ra khỏi vùng an toàn.','Bạn muốn cho phép mình bắt đầu điều gì?'],
 ['The Magician','Manifestation','Nguồn lực và năng lực hành động đang ở trong tay bạn.','Đừng phân tán sức lực hoặc cố kiểm soát người khác.','Bạn có thể bắt đầu bằng công cụ nào đang có?'],
 ['The High Priestess','Intuition','Lắng nghe trực giác, quan sát điều chưa hiển lộ.','Tránh nhầm trực giác với suy đoán hoặc lo lắng.','Điều gì bên trong bạn đang cần lắng nghe?'],
 ['The Empress','Abundance','Nuôi dưỡng sự sáng tạo, kết nối với thiên nhiên và cảm xúc.','Đừng vì chăm sóc người khác mà bỏ quên chính mình.','Bạn đang chăm sóc điều gì để nó có thể phát triển?'],
 ['The Emperor','Authority','Cấu trúc, ranh giới và kỷ luật giúp tạo nền tảng bền vững.','Sự cứng nhắc có thể khiến người khác khó kết nối với bạn.','Ranh giới nào bạn cần đặt ra?'],
 ['The Hierophant','Tradition','Học từ hệ thống, truyền thống và những người đi trước.','Bạn có thể cần xem lại các khuôn mẫu không còn phù hợp.','Bạn đang thật sự tin vào giá trị nào?'],
 ['The Lovers','Choices','Kết nối, sự hòa hợp và những lựa chọn theo giá trị trái tim.','Né tránh quyết định có thể làm mối quan hệ mơ hồ.','Lựa chọn nào phản ánh con người bạn muốn trở thành?'],
 ['The Chariot','Determination','Tập trung ý chí và hành động để đi về phía trước.','Thiếu hướng đi sẽ khiến năng lượng phân tán.','Điều gì xứng đáng với sự quyết tâm của bạn?'],
 ['Strength','Inner courage','Sự kiên nhẫn và lòng dịu dàng cũng là sức mạnh.','Đừng ép mình trở nên cứng rắn hơn mức cần thiết.','Bạn có thể đối diện khó khăn bằng lòng bao dung không?'],
 ['The Hermit','Reflection','Một khoảng lặng sẽ giúp bạn nhìn rõ câu hỏi lớn.','Cô lập quá lâu có thể làm bạn đánh mất sự hỗ trợ.','Bạn cần lùi lại để hiểu điều gì?'],
 ['Wheel of Fortune','Cycles','Thay đổi và những chu kỳ mới đang chuyển động.','Không phải mọi biến động đều nằm trong tầm kiểm soát.','Bạn sẽ thích nghi với thay đổi bằng cách nào?'],
 ['Justice','Balance','Sự thật, trách nhiệm và công bằng cần được đặt lên trước.','Đừng né tránh hậu quả hoặc đánh giá vội vàng.','Bạn cần nhìn nhận việc gì khách quan hơn?'],
 ['The Hanged Man','Perspective','Tạm dừng và nhìn tình huống từ một góc mới.','Trì hoãn vô nghĩa khác với dừng lại có chủ đích.','Bạn có đang bám víu một góc nhìn cũ?'],
 ['Death','Transformation','Sự khép lại mở đường cho một chu kỳ phát triển mới.','Kháng cự thay đổi có thể khiến bạn thêm nặng nề.','Điều gì đã đến lúc nên buông xuống?'],
 ['Temperance','Harmony','Điều độ, kiên nhẫn và hòa hợp là chìa khóa.','Tránh những lựa chọn quá cực đoan hoặc mất nhịp.','Bạn có thể cân bằng hai nhu cầu nào?'],
 ['The Devil','Attachment','Nhận diện các thói quen, sự ràng buộc và cám dỗ.','Đừng để nỗi sợ hoặc lệ thuộc quyết định thay bạn.','Điều gì đang giữ chân bạn?'],
 ['The Tower','Revelation','Khuôn mẫu cũ thay đổi có thể làm lộ ra sự thật cần thiết.','Hoảng loạn khiến bạn bỏ lỡ cơ hội tái xây dựng.','Nền tảng nào trong cuộc sống cần được xem xét lại?'],
 ['The Star','Hope','Hy vọng, khả năng phục hồi và năng lượng chữa lành.','Hãy kết hợp niềm tin với những bước đi thực tế.','Điều gì đang đem ánh sáng trở lại?'],
 ['The Moon','Uncertainty','Lắng nghe thế giới cảm xúc và những điều còn mơ hồ.','Cần kiểm chứng trước khi biến cảm giác thành kết luận.','Điều gì trong bạn chưa được gọi tên?'],
 ['The Sun','Clarity','Sự tươi sáng, niềm vui và những điều trở nên rõ ràng.','Bạn có thể đang cần sống giản dị và thành thật hơn.','Niềm vui nào bạn muốn vun đắp?'],
 ['Judgement','Awakening','Nhìn lại hành trình để lựa chọn một chương mới.','Đừng để lỗi cũ trở thành chiếc nhãn cố định.','Bạn đã sẵn sàng tha thứ và trưởng thành chưa?'],
 ['The World','Completion','Một vòng tròn khép lại, mở ra cảm giác kết nối và trọn vẹn.','Đừng quên ghi nhận quá trình trước khi bước tiếp.','Bạn muốn ăn mừng thành quả nào?']
];
const FILE_MAJOR=['00_Fool','01_Magician','02_High_Priestess','03_Empress','04_Emperor','05_Hierophant','06_Lovers','07_Chariot','08_Strength','09_Hermit','10_Wheel_of_Fortune','11_Justice','12_Hanged_Man','13_Death','14_Temperance','15_Devil','16_Tower','17_Star','18_Moon','19_Sun','20_Judgement','21_World'];
const majors=MAJORS.map((c,i)=>({id:`M${i}`,number:i,arcana:'Major Arcana',name:c[0],keyword:c[1],upright:c[2],reversed:c[3],reflection:c[4],localImage:`assets/cards/${FILE_MAJOR[i]}.webp`,remoteImage:`https://raw.githubusercontent.com/mixvlad/TarotCards/main/tarot/rider-waite/720px/${FILE_MAJOR[i]}.jpg`}));
const suits=[
 {key:'Wands',name:'Wands',element:'Fire',theme:'hành động, đam mê và sự sáng tạo',shadow:'bốc đồng hoặc kiệt sức',icon:'♧'},
 {key:'Cups',name:'Cups',element:'Water',theme:'cảm xúc, tình bạn và sự kết nối',shadow:'dễ bị cảm xúc chi phối',icon:'♡'},
 {key:'Swords',name:'Swords',element:'Air',theme:'tư duy, giao tiếp và những lựa chọn khó',shadow:'căng thẳng vì suy nghĩ quá nhiều',icon:'⚔'},
 {key:'Pents',name:'Pentacles',element:'Earth',theme:'nguồn lực, kỹ năng và cuộc sống vật chất',shadow:'quá lo lắng về sự ổn định',icon:'✦'}
];
const ranks=[
 ['Ace','khởi nguồn năng lượng mới','Bạn có thể bắt đầu từ một hành động nhỏ.'],
 ['Two','cân bằng và lựa chọn','Đâu là hai nhu cầu bạn cần dung hòa?'],
 ['Three','hợp tác và phát triển','Bạn muốn xây dựng điều gì cùng những người khác?'],
 ['Four','nền tảng và sự ổn định','Điều gì đang giúp bạn cảm thấy vững vàng?'],
 ['Five','xung đột và thử thách','Bạn có thể học gì từ trở ngại đang gặp?'],
 ['Six','bước tiến và sự hỗ trợ','Ai có thể đồng hành cùng bạn ở giai đoạn này?'],
 ['Seven','đánh giá và giữ vững lựa chọn','Niềm tin nào của bạn đang cần được xem xét?'],
 ['Eight','chuyển động và sự luyện tập','Bạn sẽ làm gì đều đặn trong tuần này?'],
 ['Nine','ngưỡng hoàn thành và sự kiên trì','Bạn cần bảo vệ ranh giới nào để đi tiếp?'],
 ['Ten','kết quả của một chu kỳ','Điều gì đã đến lúc khép lại?'],
 ['Page','tò mò học hỏi và tín hiệu mới','Bạn có thể tiếp cận điều này với tâm thế người mới không?'],
 ['Knight','hành động và quyết tâm','Bạn đang tiến tới điều gì và bằng tốc độ nào?'],
 ['Queen','độ chín và năng lực nuôi dưỡng','Bạn có thể chăm sóc chính mình và người khác tốt hơn ra sao?'],
 ['King','làm chủ và trách nhiệm','Bạn muốn trở thành người dẫn dắt như thế nào?']
];
const minors=suits.flatMap(s=>ranks.map((r,i)=>({
 id:`${s.key}${String(i+1).padStart(2,'0')}`,number:i+1,arcana:'Minor Arcana',suit:s.name,element:s.element,
 name:`${r[0]==='Ace'?'Ace':r[0]} of ${s.name==='Pents'?'Pentacles':s.name}`,
 keyword:`${r[0]} · ${s.element}`,
 upright:`Lá bài đề cập đến ${r[1]} trong chủ đề ${s.theme}. Hãy thử tìm một góc nhìn xây dựng từ đó.`,
 reversed:`Năng lượng ${r[1]} có thể đang bị chặn lại hoặc nghiêng về ${s.shadow}. Hãy quan sát nhu cầu thực tế trước khi hành động.`,
 reflection:r[2],
 remoteImage:`https://raw.githubusercontent.com/mixvlad/TarotCards/main/tarot/rider-waite/720px/${s.key}${String(i+1).padStart(2,'0')}.jpg`,
 localImage:`assets/cards/${s.key}${String(i+1).padStart(2,'0')}.jpg`,
 icon:s.icon
})))
const ALL=[...majors,...minors];
const api={ALL,majors,minors,suits};
root.KzoroTarot=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
