(function(root){
'use strict';
const tuvi=[
 {title:'Can Chi và Ngũ Hành',tag:'Khởi đầu',body:`<p>Tử Vi sử dụng 10 Thiên Can (Giáp, Ất, Bính, Đinh, Mậu, Kỷ, Canh, Tân, Nhâm, Quý) và 12 Địa Chi (Tý, Sửu, Dần, Mão, Thìn, Tỵ, Ngọ, Mùi, Thân, Dậu, Tuất, Hợi). Hai hệ kết hợp thành vòng 60 hoa giáp.</p><h3>Ngũ Hành</h3><p>Thủy, Mộc, Hỏa, Thổ, Kim là hệ biểu tượng dùng để xét tương sinh và tương khắc. Mỗi cung trên địa bàn cũng mang một hành tương ứng.</p><div class="lesson-callout">Tương sinh: Mộc → Hỏa → Thổ → Kim → Thủy → Mộc.<br>Tương khắc: Mộc → Thổ → Thủy → Hỏa → Kim → Mộc.</div>`,q:'Hệ Địa Chi gồm bao nhiêu chi?',answers:['10','12','14'],correct:1},
 {title:'Địa bàn và 12 cung',tag:'Nền tảng',body:`<p>Lá số gồm 12 ô xung quanh, thường đặt theo khung 4×4, phần giữa là Thiên bàn. Mỗi ô tương ứng một Địa Chi.</p><h3>Cách gọi cung</h3><p>Sau khi xác định cung Mệnh, các cung tiếp theo theo chiều thuận trên địa bàn là Phụ Mẫu, Phúc Đức, Điền Trạch, Quan Lộc, Nô Bộc, Thiên Di, Tật Ách, Tài Bạch, Tử Tức, Phu Thê, Huynh Đệ.</p><div class="lesson-callout">Bạn có thể mở trang Lá số và bấm từng ô để xem các biểu tượng của cung.</div>`,q:'Phần trung tâm lá số thường gọi là gì?',answers:['Thiên bàn','Cục bàn','Cung Hợi'],correct:0},
 {title:'Ngày âm lịch & giờ Địa Chi',tag:'Chuẩn bị',body:`<p>Tử Vi thường dùng ngày, tháng, năm âm lịch và giờ theo 12 Địa Chi. Mỗi giờ Địa Chi trải dài khoảng hai giờ hiện đại.</p><h3>Ví dụ quy ước hiện đại</h3><p>Giờ Tý khoảng 23:00–00:59, Sửu 01:00–02:59, Dần 03:00–04:59, Mão 05:00–06:59. Các giờ tiếp theo dịch theo nhịp hai giờ.</p><div class="lesson-callout">Sách “Tử Vi thực hành” có một bảng giờ thay đổi theo tháng (trang PDF 6), khác bảng giờ cố định phổ biến hiện nay. Bản web ghi rõ chọn quy ước giờ Địa Chi hiện đại.</div>`,q:'Một giờ Địa Chi tương đương khoảng bao nhiêu giờ đồng hồ?',answers:['1 giờ','2 giờ','3 giờ'],correct:1},
 {title:'An Mệnh và an Thân',tag:'Thực hành',body:`<p>Đặt tháng Giêng tại cung Dần rồi đếm thuận đến tháng sinh. Từ đó, lấy giờ Tý làm mốc. Đếm <b>nghịch</b> tới giờ sinh để được cung Mệnh; đếm <b>thuận</b> để được cung Thân.</p><div class="lesson-callout">Ví dụ được ghi trong sách: người sinh tháng 5, giờ Dần sẽ có cung Mệnh tại <b>Thìn</b>.</div><p>Thân cư cung nào cho biết một chủ đề quan trọng để xem xét trong quá trình luận giải truyền thống.</p>`,q:'Cách đếm giờ khi an Mệnh là?',answers:['Thuận','Nghịch','Không cần đếm'],correct:1},
 {title:'Nạp Âm và xác định Cục',tag:'Nền tảng sao',body:`<p>Cục là một điều kiện cần để an sao Tử Vi. Từ Can Chi của cung Mệnh, xác định hành Nạp Âm rồi quy đổi thành số Cục.</p><div class="lesson-callout">Thủy Nhị Cục (2) · Mộc Tam Cục (3) · Kim Tứ Cục (4) · Thổ Ngũ Cục (5) · Hỏa Lục Cục (6).</div><p>Ví dụ trong sách: người năm Kỷ Mùi, tháng 5, ngày 12, giờ Dần có Mệnh tại Thìn và Mộc Tam Cục.</p>`,q:'Kim Tứ Cục tương ứng số mấy?',answers:['3','4','5'],correct:1},
 {title:'An 14 Chính tinh',tag:'Thực hành sao',body:`<p>14 Chính tinh được chia làm hai nhóm: vòng Tử Vi 6 sao và vòng Thiên Phủ 8 sao.</p><h3>Vòng Tử Vi</h3><p>Tử Vi, Thiên Cơ, Thái Dương, Vũ Khúc, Thiên Đồng, Liêm Trinh. Vị trí Tử Vi trước tiên được tính từ Cục và ngày âm lịch.</p><h3>Vòng Thiên Phủ</h3><p>Thiên Phủ, Thái Âm, Tham Lang, Cự Môn, Thiên Tướng, Thiên Lương, Thất Sát, Phá Quân. Hai nhóm được an theo offset cố định và trục đối xứng Dần–Thân.</p><div class="lesson-callout">Kzoro hiển thị Chính tinh màu vàng trên mỗi cung, cho phép bấm xem chi tiết.</div>`,q:'Có bao nhiêu Chính tinh trong Tử Vi Đẩu Số?',answers:['8','12','14'],correct:2},
 {title:'Phụ tinh và bộ Tứ Hóa',tag:'Đọc tổ hợp sao',body:`<p>Phụ tinh có thể an theo Can năm, Chi năm, tháng, ngày, giờ sinh hoặc từ vị trí các sao khác. Ví dụ: Văn Xương, Văn Khúc an theo giờ; Tả Phụ, Hữu Bật theo tháng; Thái Tuế theo Chi năm.</p><h3>Bộ Tứ Hóa</h3><p>Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ được gắn vào vị trí những sao chủ theo Thiên Can năm sinh.</p><div class="lesson-callout">Muốn luận phải xét tổ hợp, cung và sự hỗ trợ/xung chiếu — không tách một sao để phán cả đời người.</div>`,q:'Văn Xương và Văn Khúc thường an theo yếu tố nào?',answers:['Giờ sinh','Tháng sinh','Tuổi mụ'],correct:0},
 {title:'Đại hạn & Tiểu hạn',tag:'Kết hợp thực hành',body:`<p>Đại hạn chia thành các chặng 10 năm, tuổi khởi theo số Cục. Chiều đi dựa vào âm dương của Can năm và giới tính truyền thống.</p><h3>Tiểu hạn</h3><p>Tiểu hạn chạy theo từng tuổi, bắt đầu từ vị trí ứng với nhóm tuổi năm sinh; nam thường đi thuận và nữ đi nghịch theo phương pháp trong tài liệu đính kèm.</p><div class="lesson-callout">Mốc tuổi trong Kzoro theo tuổi mụ (năm xem − năm âm sinh + 1). Kết quả dùng để học và đối chiếu quy tắc; không được dùng như lời xác định biến cố.</div>`,q:'Mỗi Đại hạn có khoảng thời gian bao lâu?',answers:['5 năm','10 năm','12 năm'],correct:1},
 {title:'Độ sáng chính tinh: Miếu – Vượng – Đắc – Bình – Hãm',tag:'Đọc chính tinh theo cung',body:`<p>Cùng một sao khi đóng vào các Địa Chi khác nhau có thể được sách Tử Vi thực hành mô tả là Miếu, Vượng, Đắc, Bình hoặc Hãm. Kzoro hiện hiển thị nhãn độ sáng cho những sao/cung có thể đối chiếu từ chương Chư tinh thể tính cách.</p><p>Không nên suy luận rằng Hãm chắc chắn xấu hoặc Miếu chắc chắn tốt. Một cung còn chịu ảnh hưởng của các sao khác, tam hợp/xung chiếu và Mệnh–Cục.</p><div class="lesson-callout">Ví dụ: sách ghi sao Tử Vi ở Tý, Ngọ, Dần, Thân là Miếu; Thìn, Tuất là Vượng; Sửu, Mùi là Đắc; bốn cung còn lại Bình.</div>`,q:'Độ sáng của sao dùng để xem điều gì?',answers:['Vị trí và trạng thái của sao trong cung','Màu sắc website','Tài khoản người dùng'],correct:0},
 {title:'Sao lưu niên và phối hợp luận giải',tag:'Xem năm cần khảo sát',body:`<p>Khi chọn năm xem, Kzoro bổ sung các sao thuộc lớp lưu niên: Lưu Thái Tuế, Lưu Lộc Tồn, Lưu Kình/Đà, Lưu Thiên Mã và Lưu Tứ Hóa. Các sao lưu năm không được hiểu là chính tinh gốc của lá số.</p><p>Tại phần chi tiết cung, hãy đọc thông tin Tam hợp, Xung chiếu và các gợi ý phối hợp sao. Bạn cũng có thể dùng công cụ Luận giải AI kết hợp NotebookLM ngay dưới lá số.</p><div class="lesson-callout">Nếu năm xem thay đổi, vị trí sao lưu cũng có thể thay đổi, còn vị trí chính tinh theo giờ/ngày/tháng/năm sinh không đổi.</div>`,q:'Sao lưu niên thay đổi theo yếu tố nào?',answers:['Năm được chọn để xem','Màu nền trang web','Tên người dùng'],correct:0}
];

const tarot=[
 {
   title:'Smith–Waite 1909: Cấu trúc & Nghệ thuật',
   tag:'Nhập môn · 01',
   cards:['M0','M1','M2'],
   body:`<p>Bộ bài <b>Rider–Waite–Smith (RWS)</b> xuất bản năm 1909 là bước ngoặt của Tarot hiện đại: lần đầu tiên cả 56 lá Ẩn phụ đều được họa sĩ <b>Pamela Colman Smith</b> minh họa bằng những khung cảnh giàu biểu tượng thay vì chỉ vẽ số lượng gậy, cốc, kiếm hay xu.</p>
   <h3>Cấu trúc 78 lá bài</h3>
   <ul><li><b>22 lá Major Arcana (Ẩn chính):</b> Các nguyên mẫu lớn, bài học cuộc đời và bước ngoặt sâu sắc.</li><li><b>40 lá Minor Arcana số (Ace–10):</b> Diễn biến thường nhật trong 4 lĩnh vực năng lượng.</li><li><b>16 lá Court Cards (Hoàng gia):</b> Tính cách, vai trò xã hội hoặc cách bạn tiếp cận vấn đề.</li></ul>
   <div class="lesson-callout"><b>Nguyên tắc vàng cho người mới:</b> Đừng học vẹt từ khóa. Hãy coi mỗi lá RWS như một bức ảnh cắt từ một bộ phim — nhân vật đang làm gì, nhìn về đâu, cầm gì trên tay?</div>`,
   practice:'Quan sát 3 lá minh họa bên trên (The Fool, The Magician, The High Priestess): ghi ra 3 chi tiết màu sắc hoặc đồ vật khiến bạn chú ý nhất trước khi đọc sách.',
   q:'Điểm đột phá lớn nhất của bộ Rider–Waite–Smith (1909) là gì?',
   answers:['Minh họa khung cảnh có cốt truyện cho cả 56 lá Ẩn phụ','Chỉ có 22 lá bài','Loại bỏ hoàn toàn nguyên tố'],
   correct:0
 },
 {
   title:'Hành trình Kẻ Khờ (The Fool’s Journey)',
   tag:'Nhập môn · 02',
   cards:['M0','M7','M13','M21'],
   body:`<p>22 lá Major Arcana không đứng rời rạc mà nối tiếp thành một câu chuyện trưởng thành gọi là <b>Hành trình của Kẻ Khờ</b> — từ số 0 (tiềm năng thuần khiết) đến XXI (sự trọn vẹn).</p>
   <h3>Ba chặng phát triển của 22 lá Ẩn chính</h3>
   <ul>
     <li><b>Chặng 1 — Thế giới bên ngoài (I Magician → VII Chariot):</b> Khám phá bản thân, học hỏi từ gia đình/xã hội, đưa ra lựa chọn và khẳng định ý chí.</li>
     <li><b>Chặng 2 — Thế giới nội tâm (VIII Strength → XIV Temperance):</b> Lùi lại chiêm nghiệm, đối diện công lý, chấp nhận biến đổi (Death) và học cách cân bằng.</li>
     <li><b>Chặng 3 — Thức tỉnh & Hợp nhất (XV Devil → XXI World):</b> Nhìn thẳng vào ràng buộc, phá vỡ ảo tưởng (Tower), tìm lại ánh sáng (Star, Sun) và hoàn thành chu kỳ.</li>
   </ul>
   <div class="lesson-callout">Khi trải bài 3 lá có từ 2 lá Major Arcana trở lên, chủ đề câu hỏi thường chạm tới một bài học lớn hoặc giai đoạn chuyển mình quan trọng.</div>`,
   practice:'Tự chọn 1 lá Major Arcana mà bạn thấy giống giai đoạn hiện tại của mình nhất và viết 2 câu lý giải vì sao.',
   q:'Chặng thứ hai của Hành trình Kẻ Khờ (từ Strength đến Temperance) tập trung vào điều gì?',
   answers:['Thế giới nội tâm, chiêm nghiệm và cân bằng','Tích lũy tài sản vật chất','Khởi đầu ngây thơ chưa trải đời'],
   correct:0
 },
 {
   title:'Bốn Nguyên tố & Động lực trong Trải bài',
   tag:'Nền tảng · 03',
   cards:['Wands01','Cups01','Swords01','Pents01'],
   body:`<p>56 lá Minor Arcana chia làm 4 bộ tương ứng 4 nguyên tố cổ điển. Hiểu nguyên tố giúp bạn đoán nhanh <b>khí chất</b> của cả trải bài chỉ trong 5 giây đầu tiên.</p>
   <ul>
     <li><b>Wands (Lửa):</b> Đam mê, hành động, sáng tạo, ý chí, tốc độ.</li>
     <li><b>Cups (Nước):</b> Cảm xúc, trực giác, tình yêu, kết nối, chữa lành.</li>
     <li><b>Swords (Khí):</b> Tư duy, lý trí, ngôn từ, sự thật, xung đột nội tâm.</li>
     <li><b>Pentacles (Đất):</b> Công việc, tiền bạc, sức khỏe, kỹ năng thực tế, sự bền vững.</li>
   </ul>
   <h3>Tương tác Nguyên tố (Elemental Dignities)</h3>
   <div class="lesson-callout"><b>Tăng cường nhau:</b> Lửa + Khí (ý tưởng thổi bùng hành động), Nước + Đất (cảm xúc nuôi dưỡng thành quả).<br><b>Đối lập / cần dung hòa:</b> Lửa + Nước (cảm xúc làm dịu hoặc dập lửa), Khí + Đất (suy nghĩ nhiều nhưng chậm thực thi).</div>`,
   practice:'Hãy tưởng tượng trải bài 3 lá của bạn có 2 lá Swords và 1 lá Wands (không có Cups/Pentacles): điều gì đang dư thừa và điều gì đang thiếu?',
   q:'Trong tương tác nguyên tố, cặp nào thường hỗ trợ và khuếch đại nhau mạnh nhất?',
   answers:['Lửa và Khí (Wands + Swords)','Lửa và Nước (Wands + Cups)','Chỉ có các lá cùng số'],
   correct:0
 },
 {
   title:'Số học trong Tarot (Ace đến Ten)',
   tag:'Nền tảng · 04',
   cards:['Wands03','Cups05','Swords08','Pents10'],
   body:`<p>Thay vì phải nhớ thuộc lòng 40 lá số riêng lẻ, bạn chỉ cần ghép <b>Ý nghĩa Con số (1–10)</b> với <b>Nguyên tố của Bộ bài</b>. Công thức: <code>Số + Nguyên tố = Ý nghĩa lõi</code>.</p>
   <ul>
     <li><b>Ace (1):</b> Hạt giống, cơ hội thuần khiết mới chớm.</li>
     <li><b>2:</b> Đối cực, lựa chọn, cân bằng, hợp tác đôi.</li>
     <li><b>3:</b> Khởi sắc, mở rộng, cộng tác, kết quả bước đầu.</li>
     <li><b>4:</b> Ổn định, nền tảng, nghỉ ngơi hoặc trì trệ.</li>
     <li><b>5:</b> Biến động, thử thách, va chạm để trưởng thành.</li>
     <li><b>6:</b> Hài hòa trở lại, bước tiến, hỗ trợ, chuyển giao.</li>
     <li><b>7:</b> Đánh giá lại, kiên định, chiến lược hoặc thử sức bền.</li>
     <li><b>8:</b> Chuyển động nhanh, rèn luyện kỹ năng hoặc cảm giác bị kẹt.</li>
     <li><b>9:</b> Gần đích, độ chín cá nhân, ranh giới riêng.</li>
     <li><b>10:</b> Hoàn tất chu kỳ, gánh nặng hoặc viên mãn trước khi sang vòng mới.</li>
   </ul>
   <div class="lesson-callout">Ví dụ: <b>Số 5</b> là thử thách → 5 of Wands (cạnh tranh), 5 of Cups (nuối tiếc cảm xúc), 5 of Swords (tranh cãi tư duy), 5 of Pentacles (khó khăn vật chất).</div>`,
   practice:'Áp dụng công thức Số + Nguyên tố để tự đoán ý nghĩa của 4 lá số 4 (4 of Wands, 4 of Cups, 4 of Swords, 4 of Pentacles), rồi đối chiếu trong Thư viện.',
   q:'Con số nào trong Tarot thường gắn với thử thách, va chạm hoặc bất ổn?',
   answers:['Số 4','Số 5','Số 10'],
   correct:1
 },
 {
   title:'Giải mã 16 lá Hoàng gia (Court Cards)',
   tag:'Nền tảng · 05',
   cards:['Wands11','Swords12','Cups13','Pents14'],
   body:`<p>Court Cards thường khiến người học bối rối nhất vì chúng có thể đại diện cho: <b>(1) Một con người thật</b>, <b>(2) Một khía cạnh tính cách bên trong bạn</b>, hoặc <b>(3) Cách bạn nên hành xử trong tình huống</b>.</p>
   <ul>
     <li><b>Page (Tiểu đồng — Đất của bộ):</b> Tâm thế người học, tò mò, tin nhắn mới, bước khởi động hồn nhiên.</li>
     <li><b>Knight (Kỵ sĩ — Lửa của bộ):</b> Chuyển động, nhiệt huyết, theo đuổi mục tiêu (đôi khi hơi vội).</li>
     <li><b>Queen (Nữ hoàng — Nước của bộ):</b> Làm chủ bên trong, nuôi dưỡng, thấu hiểu và thu hút tự nhiên.</li>
     <li><b>King (Quốc vương — Khí của bộ):</b> Làm chủ bên ngoài, dẫn dắt, thiết lập cấu trúc và chịu trách nhiệm.</li>
   </ul>
   <div class="lesson-callout">Mẹo đọc hướng nhìn: Trong RWS, các Kỵ sĩ và Quốc vương nhìn về hướng nào (trái = quá khứ, phải = tương lai, thẳng = hiện tại) thường gợi ý nơi họ đang đặt sự chú ý.</div>`,
   practice:'So sánh Queen of Cups và King of Pentacles: nếu hai lá này xuất hiện cho cùng một câu hỏi về công việc, lời khuyên hành xử sẽ khác nhau ra sao?',
   q:'Lá Hoàng gia nào đại diện cho năng lực làm chủ hướng nội và nuôi dưỡng?',
   answers:['Page','Knight','Queen'],
   correct:2
 },
 {
   title:'Đọc Biểu tượng & Màu sắc kinh điển RWS',
   tag:'Thực hành · 06',
   cards:['M17','M18','M19'],
   body:`<p>Pamela Colman Smith dùng bảng màu và mô-típ lặp lại xuyên suốt 78 lá bài để tạo ra “ngôn ngữ thị giác” thống nhất:</p>
   <ul>
     <li><b>Màu vàng / mặt trời:</b> Ý thức sáng rõ, niềm vui, năng lượng sống (The Fool, The Sun, 10 of Cups).</li>
     <li><b>Màu xanh dương / nước:</b> Tiềm thức, cảm xúc, sự tĩnh lặng (High Priestess, The Star, The Moon).</li>
     <li><b>Màu đỏ:</b> Đam mê, hành động, sức mạnh ý chí (Magician, Emperor, Justice).</li>
     <li><b>Màu xám / mây đen:</b> Do dự, sương mù nhận thức hoặc thử thách cần vượt qua.</li>
     <li><b>Hoa hồng trắng & đỏ:</b> Sự thuần khiết (trắng) kết hợp với khát vọng sống (đỏ).</li>
   </ul>
   <div class="lesson-callout">Hãy luyện thói quen <b>30 giây không nhìn sách</b>: gọi tên mọi đồ vật trong tranh trước, rồi mới hỏi chúng liên quan gì đến câu hỏi của người xem.</div>`,
   practice:'Mở lá The Star và The Moon cạnh nhau: cả hai đều có nước, bầu trời và ánh sáng, nhưng cảm giác của hai khung cảnh khác nhau ở điểm nào?',
   q:'Trong bảng màu RWS, nước và tông xanh dương thường tượng trưng cho điều gì?',
   answers:['Tiềm thức, trực giác và thế giới cảm xúc','Tiền bạc và bất động sản','Sự nóng nảy và tranh đấu'],
   correct:0
 },
 {
   title:'Upright & Reversed: 4 Cách đọc Lá Ngược',
   tag:'Thực hành · 07',
   cards:['M12','M15','M16'],
   body:`<p>Lá ngược (Reversed) <b>không đồng nghĩa với “xấu”</b>. Thay vào đó, hãy xem nó như một dòng năng lượng đang gặp thay đổi về cường độ hoặc hướng đi. Có 4 góc tiếp cận rất hiệu quả:</p>
   <ul>
     <li><b>1. Hướng nội:</b> Năng lượng diễn ra âm thầm bên trong thay vì bộc lộ ra ngoài (ví dụ The Sun ngược: cần tự tìm niềm vui nội tại thay vì chờ công nhận).</li>
     <li><b>2. Trì hoãn / Bị chặn:</b> Điều lá bài nói vẫn đúng nhưng chưa tới lúc hoặc còn rào cản.</li>
     <li><b>3. Thái quá hoặc Thiếu hụt:</b> Quá ít hoặc quá mức phẩm chất của lá xuôi (Emperor ngược: quá kiểm soát hoặc thiếu kỷ luật).</li>
     <li><b>4. Giải phóng / Đảo chiều nhẹ nhàng:</b> Với các lá căng thẳng như 8 of Swords hay The Devil, chiều ngược đôi khi lại là dấu hiệu đang tháo gỡ ràng buộc!</li>
   </ul>`,
   practice:'Thử giải thích lá The Devil (Ngược) và The Sun (Ngược) theo cả 2 góc nhìn: “hướng nội” và “đang tháo gỡ”.',
   q:'Nhận định nào sau đây đúng nhất về lá bài Reversed (Ngược)?',
   answers:['Luôn mang nghĩa xui rủi tuyệt đối','Biểu thị năng lượng bị chặn, hướng nội, thái quá hoặc đang tháo gỡ','Chỉ dùng để hủy bỏ trải bài'],
   correct:1
 },
 {
   title:'Nghệ thuật Đặt Câu Hỏi Đúng',
   tag:'Thực hành · 08',
   cards:['M6','M9','M14'],
   body:`<p>Chất lượng câu trả lời Tarot phụ thuộc 70% vào cách đặt câu hỏi. Câu hỏi đóng (“Có/Không”, “Bao giờ tôi giàu?”) thường khiến người xem thụ động và dễ lệ thuộc.</p>
   <h3>Công thức chuyển đổi câu hỏi mở</h3>
   <ul>
     <li><i>Tránh:</i> “Người ấy có thích tôi không?” → <i>Đổi thành:</i> “Động lực chính trong mối quan hệ này là gì và tôi nên ứng xử thế nào?”</li>
     <li><i>Tránh:</i> “Tôi có nên nghỉ việc không?” → <i>Đổi thành:</i> “Điều gì đang giúp ích và điều gì đang cản trở tôi ở công việc hiện tại?”</li>
   </ul>
   <div class="lesson-callout">Câu hỏi tốt luôn đặt <b>quyền chủ động</b> trở lại vào tay người hỏi: bắt đầu bằng <i>Điều gì, Như thế nào, Cần lưu tâm gì</i>.</div>`,
   practice:'Viết lại 2 câu hỏi Có/Không mà bạn hay thắc mắc thành câu hỏi mở mang tính hành động.',
   q:'Kiểu câu hỏi nào giúp trải bài Tarot phát huy giá trị chiêm nghiệm tốt nhất?',
   answers:['Câu hỏi mở tập trung vào góc nhìn và hành động của bản thân','Câu hỏi đoán chính xác ngày giờ xảy ra sự kiện','Câu hỏi chẩn đoán bệnh lý'],
   correct:0
 },
 {
   title:'Kỹ thuật Kết nối Nhiều Lá Bài (Storytelling)',
   tag:'Chuyên sâu · 09',
   cards:['M1','Wands08','Pents09'],
   body:`<p>Người mới thường đọc từng lá rời rạc như 3 đoạn văn riêng. Người đọc thành thạo sẽ <b>xâu chuỗi chúng thành một mạch chuyện liền mạch</b> qua 4 bước:</p>
   <ul>
     <li><b>Bước 1 — Quét tổng thể:</b> Bao nhiêu Major Arcana? Nguyên tố nào chiếm ưu thế, nguyên tố nào vắng mặt?</li>
     <li><b>Bước 2 — Tìm cặp lặp & tương phản:</b> Có 2 lá cùng số không (ví dụ hai số 3 = giai đoạn mở rộng)? Có lá đối lập năng lượng không?</li>
     <li><b>Bước 3 — Đọc hướng chuyển động:</b> Từ lá 1 → lá 2 → lá 3, năng lượng đang mở ra hay thu hẹp lại?</li>
     <li><b>Bước 4 — Chốt 1 thông điệp hành động:</b> Tóm gọn toàn bộ trải bài trong đúng 1–2 câu thực tế.</li>
   </ul>
   <div class="lesson-callout">Hãy thử sang tab <b>Phòng Thực Hành</b> ngay trong Học viện Tarot để luyện ghép chuyện 3 lá với tình huống thực tế!</div>`,
   practice:'Nhìn chuỗi 3 lá minh họa (Magician → 8 of Wands → 9 of Pentacles): hãy kể lại câu chuyện này trong đúng 2 câu.',
   q:'Bước đầu tiên nên làm khi nhìn một trải bài 3 lá là gì?',
   answers:['Quét tổng thể tỷ lệ Major/Minor và nguyên tố chủ đạo','Chỉ đọc lá cuối cùng','Bỏ qua vị trí trải bài'],
   correct:0
 },
 {
   title:'Các Trải bài Mở rộng: 3 lá, 5 lá & Quyết định',
   tag:'Chuyên sâu · 10',
   cards:['Swords02','M10','M11'],
   body:`<p>Ngoài trải 1 lá và 3 lá (Bối cảnh – Thách thức – Gợi ý), bạn có thể linh hoạt chọn cấu trúc trải bài phù hợp mục tiêu:</p>
   <ul>
     <li><b>Trải Quyết định 2 ngả (5 lá):</b> Lá 1 (Bản chất vấn đề) · Lá 2–3 (Hướng A & kết quả khả dĩ) · Lá 4–5 (Hướng B & kết quả khả dĩ).</li>
     <li><b>Trải Quan hệ (5 lá):</b> Góc nhìn của bạn · Góc nhìn đối phương · Điểm kết nối chung · Thử thách · Gợi ý dung hòa.</li>
     <li><b>Celtic Cross (10 lá):</b> Trải bài cổ điển phân tích sâu hiện tại, cản trở, tiềm thức, quá khứ, tương lai gần và kết quả.</li>
   </ul>`,
   practice:'Với câu hỏi chọn giữa hai cơ hội việc làm, trải bài nào phù hợp nhất và bạn sẽ đặt tên 5 vị trí ra sao?',
   q:'Trải bài Quyết định 2 ngả phù hợp nhất khi nào?',
   answers:['Khi cần so sánh hai lựa chọn cụ thể cùng ưu/nhược điểm','Khi muốn rút nhanh thông điệp buổi sáng','Khi chỉ muốn học tên lá bài'],
   correct:0
 },
 {
   title:'Cặp Lá Kinh điển & Tổ hợp Thường gặp',
   tag:'Chuyên sâu · 11',
   cards:['M16','M17','M13','M19'],
   body:`<p>Một số cặp lá khi đứng cạnh nhau tạo ra sắc thái ý nghĩa rất rõ rệt:</p>
   <ul>
     <li><b>The Tower + The Star:</b> Sau biến cố làm sụp đổ cấu trúc cũ là giai đoạn chữa lành và hy vọng rõ ràng hơn.</li>
     <li><b>Death + The Sun:</b> Khép lại một chương đã hết duyên để bước sang giai đoạn minh bạch, nhẹ nhõm.</li>
     <li><b>The Fool + The Magician:</b> Không chỉ có cảm hứng mới mà còn đủ kỹ năng để bắt tay vào làm ngay.</li>
     <li><b>The Hermit + High Priestess:</b> Thời điểm nên giữ im lặng, lắng nghe trực giác sâu thay vì vội chia sẻ kế hoạch.</li>
   </ul>`,
   practice:'Nếu gặp cặp 5 of Pentacles đi cùng The Star, thông điệp sẽ khác gì so với 5 of Pentacles đi cùng 8 of Pentacles?',
   q:'Cặp lá The Tower đi liền với The Star thường gợi mở thông điệp gì?',
   answers:['Sự đổ vỡ cũ mở đường cho quá trình chữa lành và hy vọng mới','Không có thay đổi nào xảy ra','Chỉ nói về du lịch'],
   correct:0
 },
 {
   title:'Nhật ký Tarot & Đạo đức Người Đọc Bài',
   tag:'Chuyên sâu · 12',
   cards:['M11','M14','M20'],
   body:`<p>Cách tiến bộ nhanh nhất khi học Tarot là <b>rút 1 lá mỗi sáng và đối chiếu lại vào buổi tối</b> trong 30 ngày. Sau một tháng, bạn sẽ có “từ điển sống” bằng chính trải nghiệm của mình.</p>
   <h3>Nguyên tắc đạo đức cốt lõi</h3>
   <ul>
     <li><b>Tôn trọng ranh giới:</b> Luôn xin phép trước khi đọc bài cho người khác; không đọc lén đời tư của bên thứ ba.</li>
     <li><b>Không thay thế chuyên môn:</b> Tuyệt đối không chẩn đoán y tế, phán quyết pháp lý hay bảo đảm đầu tư tài chính bằng Tarot.</li>
     <li><b>Trao quyền thay vì gieo sợ hãi:</b> Mọi lá bài đều mang cả cơ hội lẫn bài học — mục tiêu là giúp người nghe sáng suốt hơn, không phải lo âu hơn.</li>
   </ul>`,
   practice:'Mở mục Nhật ký trải bài ở trang Tarot và lưu lại trải bài đầu tiên kèm 2 dòng cảm nhận cá nhân.',
   q:'Cách sử dụng Tarot có trách nhiệm và bền vững nhất là gì?',
   answers:['Xem như công cụ chiêm nghiệm, trao quyền lựa chọn và tôn trọng giới hạn chuyên môn','Khẳng định chắc chắn tương lai không thể đổi','Thay thế bác sĩ và luật sư'],
   correct:0
 }
];

const tarotCases=[
 {
   id:'case_career_stuck',
   title:'Tình huống 01 · Công việc chững lại & muốn nhảy việc',
   level:'Cơ bản',
   question:'“Mình đang thấy cạn năng lượng ở công việc hiện tại, có nên chuyển hướng trong 3 tháng tới không?”',
   cards:[
     {id:'Pents08',position:'Bối cảnh',reversed:false},
     {id:'Wands10',position:'Thách thức',reversed:false},
     {id:'M0',position:'Gợi ý',reversed:false}
   ],
   hint:'Bối cảnh 8 of Pentacles cho thấy bạn đã rèn kỹ năng rất chăm chỉ và có tay nghề vững. Thách thức 10 of Wands chỉ ra sự quá tải do ôm đồm quá nhiều trách nhiệm chứ không phải thiếu năng lực. Gợi ý The Fool khuyến khích mở lòng với một hướng đi mới mẻ hoặc thử nghiệm dự án nhỏ để lấy lại cảm hứng — nhưng hãy buông bớt gánh nặng cũ trước khi bước tiếp.'
 },
 {
   id:'case_love_unclear',
   title:'Tình huống 02 · Mối quan hệ đang thiếu rõ ràng',
   level:'Cơ bản',
   question:'“Mối quan hệ giữa mình và người ấy gần đây khá lạnh nhạt, mình nên nhìn nhận và ứng xử thế nào?”',
   cards:[
     {id:'Swords02',position:'Bối cảnh',reversed:false},
     {id:'M18',position:'Thách thức',reversed:false},
     {id:'Cups13',position:'Gợi ý',reversed:false}
   ],
   hint:'2 of Swords cho thấy cả hai đang né tránh cuộc trò chuyện thẳng thắn vì sợ tổn thương. The Moon nhấn mạnh sự suy diễn và hiểu lầm khi thiếu thông tin rõ ràng. Queen of Cups gợi ý cách tiếp cận mềm mỏng, lắng nghe cảm xúc thật của chính mình trước rồi chia sẻ chân thành bằng sự đồng cảm thay vì chất vấn.'
 },
 {
   id:'case_new_project',
   title:'Tình huống 03 · Chuẩn bị khởi động dự án cá nhân',
   level:'Trung cấp',
   question:'“Mình muốn bắt đầu một dự án riêng song song với việc học/làm, điều gì cần lưu ý nhất?”',
   cards:[
     {id:'M1',position:'Bối cảnh',reversed:false},
     {id:'Swords07',position:'Thách thức',reversed:true},
     {id:'Pents03',position:'Gợi ý',reversed:false}
   ],
   hint:'The Magician khẳng định bạn đã có đủ công cụ và kỹ năng nền tảng để bắt đầu. Thách thức 7 of Swords (Ngược) nhắc nhở sự minh bạch với chính mình — tránh trì hoãn bằng kế hoạch quá cầu toàn hoặc ngại nhờ giúp đỡ. 3 of Pentacles là lời khuyên rõ ràng: hãy tìm đồng đội, mentor hoặc phản hồi sớm từ người dùng thay vì làm một mình.'
 },
 {
   id:'case_burnout',
   title:'Tình huống 04 · Áp lực tâm lý & mất phương hướng',
   level:'Trung cấp',
   question:'“Gần đây mình hay lo âu vì so sánh bản thân với bạn bè, mình cần làm gì để cân bằng lại?”',
   cards:[
     {id:'Swords09',position:'Bối cảnh',reversed:false},
     {id:'M15',position:'Thách thức',reversed:true},
     {id:'M14',position:'Gợi ý',reversed:false}
   ],
   hint:'9 of Swords phản ánh nỗi lo phần lớn nằm trong suy nghĩ lặp đi lặp lại vào ban đêm. Thách thức The Devil (Ngược) lại là tín hiệu tích cực: bạn đã nhận ra mình đang bị trói buộc bởi áp lực so sánh và hoàn toàn có thể tháo gỡ. Temperance khuyên quay về nhịp sống điều độ, đi từng bước nhỏ bền bỉ thay vì ép bản thân chạy nước rút.'
 },
 {
   id:'case_major_shift',
   title:'Tình huống 05 · Bước ngoặt lớn sau thất bại',
   level:'Nâng cao',
   question:'“Kế hoạch mình đặt nhiều kỳ vọng vừa không thành, mình nên rút ra điều gì cho chặng tiếp theo?”',
   cards:[
     {id:'M16',position:'Bối cảnh',reversed:false},
     {id:'Cups05',position:'Thách thức',reversed:false},
     {id:'M17',position:'Gợi ý',reversed:false}
   ],
   hint:'Cặp lá kinh điển The Tower → 5 of Cups → The Star: The Tower cho thấy nền tảng cũ vốn đã có điểm yếu cần bộc lộ sớm. 5 of Cups nhắc bạn đừng nhìn mãi vào 3 chiếc cốc đã đổ mà quên phía sau vẫn còn 2 chiếc cốc nguyên vẹn (kinh nghiệm và mối quan hệ còn lại). The Star mang đến giai đoạn phục hồi, tái thiết lập mục tiêu thực tế và vững vàng hơn.'
 }
];

const tarotReference={
  elements:[
    {name:'Wands · Lửa',symbol:'🜂',color:'fire',keywords:'Hành động · Đam mê · Sáng tạo · Ý chí',strength:'Khởi xướng nhanh, truyền cảm hứng, dám thử thách.',shadow:'Nóng vội, dễ kiệt sức, thiếu kiên nhẫn.'},
    {name:'Cups · Nước',symbol:'🜄',color:'water',keywords:'Cảm xúc · Trực giác · Quan hệ · Chữa lành',strength:'Đồng cảm sâu, kết nối chân thành, giàu nghệ thuật.',shadow:'Nhạy cảm quá mức, né tránh thực tế, lệ thuộc cảm xúc.'},
    {name:'Swords · Khí',symbol:'🜁',color:'air',keywords:'Tư duy · Sự thật · Giao tiếp · Quyết đoán',strength:'Phân tích sắc bén, minh bạch, giải quyết vấn đề rõ ràng.',shadow:'Lo âu, suy nghĩ quá đà, lời nói sắc lạnh.'},
    {name:'Pentacles · Đất',symbol:'🜃',color:'earth',keywords:'Nguồn lực · Kỹ năng · Sức khỏe · Bền vững',strength:'Thực tế, kiên trì, xây dựng thành quả hữu hình.',shadow:'Cứng nhắc, ngại thay đổi, quá lo lắng vật chất.'}
  ],
  numerology:[
    ['Ace (1)','Hạt giống & khởi nguyên thuần khiết'],
    ['2','Cân bằng, đối cực & lựa chọn'],
    ['3','Khởi sắc, sáng tạo & hợp tác'],
    ['4','Nền tảng, cấu trúc & nghỉ ngơi'],
    ['5','Thử thách, va chạm & thích nghi'],
    ['6','Hài hòa trở lại, hỗ trợ & tiến triển'],
    ['7','Đánh giá lại, chiến lược & kiên định'],
    ['8','Chuyển động, rèn luyện & bứt phá'],
    ['9','Độ chín cá nhân, thành tựu & ranh giới'],
    ['10','Hoàn tất chu kỳ & chuyển giao sang vòng mới']
  ],
  courts:[
    ['Page','Học hỏi, tò mò, tín hiệu mới (Đất của bộ)'],
    ['Knight','Hành động, theo đuổi, chuyển động nhanh (Lửa của bộ)'],
    ['Queen','Thấu hiểu, nuôi dưỡng, làm chủ bên trong (Nước của bộ)'],
    ['King','Lãnh đạo, kỷ luật, làm chủ bên ngoài (Khí của bộ)']
  ]
};

const LESSONS={tuvi,tarot,tarotCases,tarotReference};
root.KzoroAcademy=LESSONS;
if(typeof module!=='undefined'&&module.exports)module.exports=LESSONS;
})(typeof window!=='undefined'?window:globalThis);
