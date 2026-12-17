// Locations and species use stable, append-only indices in existing journals.
export const places = [
  {name:'Hồ Đà Lạt', view:'Rừng thông · Bến gỗ', hour:16.8, water:0x206059, cost:0},
  {name:'Hồ Phú Sĩ', view:'Nhật Bản · Mùa hoa anh đào', hour:7.4, water:0x41899d, cost:40},
  {name:'Maldives', view:'San hô · Đảo dừa', hour:11.3, water:0x10cfc4, cost:70},
  {name:'Dãy Alps', view:'Thụy Sĩ · Đỉnh tuyết', hour:9.8, water:0x168994, cost:55},
  {name:'Amazon', view:'Rừng mưa · Thác nước', hour:14.4, water:0x506132, cost:80},
  {name:'Bắc Âu', view:'Tuyết rơi · Cực quang', hour:21.3, water:0x1f4b6b, cost:90},
  {name:'Miền Tây', view:'Việt Nam · Chợ nổi', hour:6.3, water:0x89733a, cost:0},
  {name:'Hồ lá đỏ', view:'Canada · Rừng thu', hour:16.9, water:0x226574, cost:45},
  {name:'Hội An', view:'Việt Nam · Phố đèn lồng', hour:18, water:0x345445, cost:65},
  {name:'Biển khơi', view:'Du thuyền · Vực sâu', hour:15.7, water:0x124887, cost:110},
  ...([
    ['Vịnh Hạ Long','Núi đá vôi',7.3,0x207970,[44,42,43,46,47,48]],
    ['Đảo Phú Quốc','Bãi dừa',17.4,0x16a9aa,[15,16,17,18,19,44,47]],
    ['Hồ Tây','Tháp ven hồ',17.7,0x527974,[0,1,2,4,5,6,11]],
    ['Hồ Ba Bể','Núi rừng',6.6,0x1c6453,[1,2,4,6,8,9]],
    ['Biển Nha Trang','Buồm trắng',12.2,0x178ec3,[15,17,18,19,20,46,47]],
    ['Rừng Cà Mau','Rễ đước',16,0x556c36,[4,5,35,36,37,38,43]],
    ['Sông Đà','Ghềnh đá',9.4,0x267c64,[1,2,5,6,8,37]],
    ['Côn Đảo','Hải đăng',18.1,0x247384,[17,18,19,20,47,48,49]],
    ['Suối Tây Bắc','Thác đầu nguồn',8,0x3c9194,[1,3,8,10,11,13]],
    ['Hawaii','Đảo núi lửa',17.5,0x0ba69e,[15,16,17,18,19,47,48]],
    ['Sông Nile','Kim tự tháp',15,0x77773c,[0,5,24,30,37]],
    ['Alaska','Sông băng',7.1,0x4885a5,[3,21,22,32,33,34,41]],
    ['Rừng trúc','Trung Quốc',10.3,0x4b8264,[1,2,6,7,11,14]],
    ['Đảo Jeju','Đá bazan',15.8,0x1b879a,[10,13,18,42,43,47]],
    ['Đầm Florida','Đầm lầy',18.4,0x475c44,[5,23,28,38,40]],
    ['Caribbean','Thuyền buồm',10,0x11a6b7,[15,16,17,18,20,48,49]],
    ['Hồ Ma','Đèn ma trơi',22,0x19453b,[5,23,24,31,52]],
    ['Đảo Hải Tặc','Tàu cờ đen',17.9,0x26746f,[17,19,20,47,49,53]],
    ['Hang Pha Lê','Thạch anh',19.3,0x2a6497,[7,14,25,32,54]],
    ['Biển Dung Nham','Núi lửa',21.1,0x6d251e,[19,47,45,48,55]],
    ['Tam Giác Bermuda','Xác tàu',5.8,0x263055,[19,48,49,50,56]],
    ['Thành phố Atlantis','Đền cổ',16.3,0x0b8d95,[14,18,20,50,57]],
    ['Hồ Thiên Đình','Cổng trời',6.5,0x6199b9,[1,7,14,45,58]],
    ['Vực Thẳm Vô Tận','Cột đá cổ',23.5,0x131e3a,[34,49,50,51,59]]
  ] as [string,string,number,number,number[]][]).map(([name,view,hour,water,ids],i)=>({name,view,hour,water,ids,cost:45+i*5}))
]
export const requiredLevel=(spot:number)=>Math.max(0,spot-23)
export const equipment = [
  {name:'Giày chống trượt', detail:'Giảm 22% tốc độ mất thăng bằng', price:45},
  {name:'Găng tay bám cần', detail:'Hồi thăng bằng nhanh hơn khi hạ lực', price:55},
  {name:'Ghế chân neo', detail:'Tăng sức trụ nếu ngồi khi giật cần', price:80},
  {name:'Cần chịu lực', detail:'Giảm sức giật và thu dây nhanh hơn', price:100},
  {name:'Giá đỡ cần', detail:'Tự hỗ trợ khi dây căng gần đỏ', price:125}
]
export const drinks = ['Cà phê','Trà nóng','Soda']
export const ranks = ['Phổ biến','Thường gặp','Ít gặp','Quý hiếm','Sử thi','Huyền thoại','Thần thoại']
export type Shape = 'fish'|'carp'|'long'|'shark'|'croc'|'ray'|'bill'|'squid'|'dragon'|'hammer'
const speciesData: [string,string,string,number,number,number,number,Shape,number,string?][] = [
  // name, scientific/common label, waters, rank, lengths (cm), largest weight (kg), silhouette, colour
  ['Cá rô phi','Oreochromis niloticus','0468',0,17,39,1.25,'carp',0x7a9574,'Thử thả phao gần bờ vào ban ngày.'],
  ['Cá chép','Cyprinus carpio','013678',1,27,65,4.53,'carp',0xbc873c,'Mưa nhẹ và chiều tối là lúc thích hợp để gặp cá chép.'],
  ['Cá trắm cỏ','Ctenopharyngodon idella','0168',2,36,86,7.76,'fish',0x729686,'Thử quăng chếch sang hai bên bến, gần đám cỏ nước.'],
  ['Cá hồi vân','Oncorhynchus mykiss','01357',3,26,62,2.81,'fish',0x997e86,'Thử quăng xa vào buổi sáng hoặc khi trời có sương.'],
  ['Cá lóc','Channa striata','068',1,32,93,6,'long',0x596344],
  ['Cá trê vàng','Clarias macrocephalus','068',0,19,55,2,'long',0x8b7340],
  ['Cá mè hoa','Hypophthalmichthys nobilis','016',2,59,140,43,'carp',0x688f94],
  ['Cá chép Koi','Nishikigoi','01',3,36,86,10,'carp',0xe57135],
  ['Cá tầm Siberi','Acipenser baerii','0357',4,115,230,135,'long',0x4b667f],
  ['Rồng hồ sương','Truyền thuyết Đà Lạt','0',6,460,850,960,'dragon',0x36ab97],
  ['Cá hương','Ayu','1',0,14,28,.29,'fish',0x91a954],
  ['Cá diếc','Carassius auratus','168',1,16,40,1.8,'carp',0xc79955],
  ['Cá chình Nhật','Anguilla japonica','18',2,39,123,5,'long',0x495647],
  ['Cá hồi anh đào','Oncorhynchus masou','15',3,39,80,7,'fish',0xcb7e78],
  ['Rồng hoa đào','Truyền thuyết Phú Sĩ','1',6,340,690,430,'dragon',0xe999b6],
  ['Cá hề','Amphiprion ocellaris','2',0,8,14,.08,'carp',0xfa7627],
  ['Cá mó xanh','Scarus','2',1,23,83,9,'carp',0x20a8a1],
  ['Cá mú nghệ','Epinephelus lanceolatus','289',2,63,230,310,'carp',0x858753],
  ['Cá đuối ó','Aetobatus narinari','29',3,90,270,160,'ray',0x406283],
  ['Cá mập vây đen','Carcharhinus melanopterus','29',3,87,190,24,'shark',0x63858c],
  ['Cá mập đầu búa','Sphyrna mokarran','29',5,275,530,550,'hammer',0x516c83],
  ['Cá rô châu Âu','Perca fluviatilis','357',0,16,48,2.7,'carp',0x74944f],
  ['Cá hồi nâu','Salmo trutta','357',1,25,97,15,'fish',0xac8c51],
  ['Cá chó phương Bắc','Esox lucius','357',2,49,138,24,'long',0x718143],
  ['Cá da trơn Wels','Silurus glanis','3',4,139,261,145,'long',0x5c675d],
  ['Thủy quái hồ băng','Huyền thoại vùng núi','35',6,540,930,1400,'dragon',0x779eed],
  ['Cá piranha đỏ','Pygocentrus nattereri','4',1,19,42,3.4,'carp',0xb25c42],
  ['Cá hoàng đế','Cichla','4',0,29,82,11,'carp',0xb39731],
  ['Cá trê đuôi đỏ','Phractocephalus hemioliopterus','4',2,58,146,62,'fish',0x4f6158],
  ['Cá hải tượng','Arapaima gigas','4',4,204,318,240,'long',0x918352],
  ['Cá sấu đen','Melanosuchus niger','4',4,310,520,490,'croc',0x445744],
  ['Cá chình điện','Electrophorus electricus','4',3,98,235,21,'long',0x686044],
  ['Cá hồi Bắc Cực','Salvelinus alpinus','57',1,31,91,13,'fish',0xb55949],
  ['Cá hồi Đại Tây Dương','Salmo salar','57',2,61,143,36,'fish',0x62879b],
  ['Cá mập Greenland','Somniosus microcephalus','5',5,340,612,1130,'shark',0x61737d],
  ['Cá tra','Pangasianodon hypophthalmus','68',1,48,116,34,'fish',0x788d99],
  ['Cá basa','Pangasius bocourti','6',0,38,97,15,'fish',0x657a99],
  ['Cá hô','Catlocarpio siamensis','6',4,121,262,242,'carp',0x697c92],
  ['Cá sấu Xiêm','Crocodylus siamensis','6',5,242,382,284,'croc',0x758349],
  ['Cá tầm trắng','Acipenser transmontanus','7',5,241,516,680,'long',0x79918d],
  ['Cá vược miệng rộng','Micropterus salmoides','7',1,22,76,10,'fish',0x7d8f45],
  ['Cá hồi đỏ','Oncorhynchus nerka','7',3,49,86,7,'fish',0xb64534],
  ['Cá đối','Mugil cephalus','28',0,22,62,4,'fish',0x6a9387],
  ['Cá chẽm','Lates calcarifer','68',2,44,147,53,'fish',0x718c9c],
  ['Cá mú đỏ','Cephalopholis miniata','28',3,21,50,3,'carp',0xda5739],
  ['Rồng đèn lồng','Truyền thuyết sông Hoài','8',6,395,762,860,'dragon',0xe4a135],
  ['Cá thu','Scomberomorus','29',0,38,98,13,'fish',0x3c8191],
  ['Cá ngừ vây vàng','Thunnus albacares','29',1,75,192,144,'fish',0x3473a0],
  ['Cá kiếm','Xiphias gladius','9',2,185,354,390,'bill',0x4566a1],
  ['Cá mập trắng','Carcharodon carcharias','9',4,324,610,1950,'shark',0x577392],
  ['Mực khổng lồ','Architeuthis','9',5,520,1220,278,'squid',0xb65460],
  ['Megalodon','Otodus megalodon · Hóa thạch sống','9',6,1040,1780,48200,'shark',0x3c5262],
  ['Cá ma phát sáng','Linh hồn hồ đêm','',4,80,180,90,'long',0x70ffb7],
  ['Cá mập vàng','Kho báu hải tặc','',5,240,480,690,'shark',0xe6932b],
  ['Cá kim cương','Ánh sáng hang sâu','',5,125,290,340,'ray',0x75cfff],
  ['Cá rồng lửa','Lửa trong lòng biển','',6,440,820,1250,'dragon',0xdd421e],
  ['Thủy quái Bermuda','Bóng ma đại dương','',6,530,1120,2100,'squid',0x8f67a4],
  ['Rồng biển','Vệ thần Atlantis','',6,785,1450,3800,'dragon',0x17d2cc],
  ['Cá chép hóa rồng','Truyền thuyết cổng trời','',6,670,970,1850,'dragon',0xf1b742],
  ['Hải thần cổ đại','Chúa tể vực thẳm','',6,1350,2150,58000,'hammer',0x7162e5],
]
export const species = speciesData.map(([name,latin,waters,rank,min,max,kg,shape,color,description],id)=>{
  const habitat=places.filter((p,i)=>'ids' in p?p.ids.includes(id):waters.includes(String(i))).map(p=>p.name)
  const note=description ?? (rank>=4 ? 'Quăng xa với mồi lớn để tăng cơ hội gặp. Khi dây căng, nhả bớt và giữ trụ.' :
    rank>=2 ? 'Thường gặp ở vùng nước sâu. Hãy thử quăng xa khỏi bến.' : 'Thử thả phao ở vùng nước nông gần bến.')
  return {id,name,latin,habitat,rank,min,max,kg,shape,color,note,rarity:ranks[rank],
    force:[.72,1,1.23,1.13][id] ?? .78+.136*rank,
    speed:[1.25,1.8,1.48,2.7][id] ?? 1.28+(id%6)*.19}
})
export const waters = places.map(place=>species.filter(f=>f.habitat.includes(place.name)))
export const reward = (id:number)=>[12,16,22,32,48,72,120][species[id].rank]
