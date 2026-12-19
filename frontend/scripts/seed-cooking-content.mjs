#!/usr/bin/env node
// Dev/staging only. Uses the seeded admin and demo member through the regular API.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { call, login, must } from './interactive/lib.mjs';

const templatePath = '/admin/recipe-templates';
const replaceImages = new Set((process.env.DEMO_REPLACE_IMAGE_IDS ?? '').split(',').filter(Boolean));
const shouldAttach = (id) => !id || replaceImages.has(id);
const photos = new Map([
  ['Rau muống', 'rau-muong'], ['Rau cải', 'rau-cai'], ['Cà chua', 'ca-chua'],
  ['Trứng gà', 'trung-ga'], ['Thịt ba chỉ', 'thit-ba-chi'], ['Cà rốt', 'ca-rot'],
  ['Rau muống xào', 'rau-muong-xao'], ['Canh rau cải', 'canh-rau-cai'],
  ['Trứng xào cà chua', 'trung-xao-ca-chua'],
]);
const recipes = [
  ['Rau muống xào', 'dinner', 12, [['Rau muống', 1, 'bó']], [
    'Rửa rau muống và để ráo.', 'Cắt rau muống thành khúc.', 'Xào rau muống trên lửa lớn đến khi vừa chín.']],
  ['Canh rau cải', 'lunch', 15, [['Rau cải', 150, 'g']], [
    'Rửa sạch rau cải.', 'Cắt rau cải thành khúc vừa ăn.', 'Đun sôi nước rồi nấu rau cải đến khi chín.']],
  ['Trứng xào cà chua', 'lunch', 15, [['Trứng gà', 2, 'quả'], ['Cà chua', 120, 'g']], [
    'Cắt cà chua thành múi.', 'Đập trứng và khuấy đều.', 'Xào cà chua rồi thêm trứng, đảo đến khi trứng chín.']],
  ['Đậu phụ sốt cà chua', 'dinner', 20, [['Đậu phụ', 1, 'bìa'], ['Cà chua', 150, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Cắt đậu phụ thành miếng vuông.', 'Thái cà chua và hành lá.', 'Xào cà chua đến mềm rồi thêm đậu phụ và đun nhỏ lửa.']],
  ['Giá đỗ xào cà rốt', 'lunch', 12, [['Giá đỗ', 110, 'g'], ['Cà rốt', 70, 'g']], [
    'Rửa sạch giá đỗ.', 'Thái cà rốt thành sợi.', 'Xào cà rốt trước, thêm giá đỗ rồi đảo đến khi chín.']],
  ['Cháo cà rốt', 'breakfast', 35, [['Gạo', 55, 'g'], ['Cà rốt', 60, 'g']], [
    'Vo gạo và để ráo.', 'Thái hạt lựu cà rốt.', 'Nấu gạo với nước đến khi hạt mềm, thêm cà rốt và đun nhỏ lửa.']],
  ['Trứng hấp hành lá', 'breakfast', 18, [['Trứng gà', 2, 'quả'], ['Hành lá', 0.25, 'bó']], [
    'Thái nhỏ hành lá.', 'Đập trứng và khuấy đều với hành lá.', 'Hấp hỗn hợp đến khi phần giữa đông lại.']],
  ['Cá basa hấp hành', 'dinner', 24, [['Cá basa', 150, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Thấm khô cá basa.', 'Cắt hành lá thành khúc và xếp cùng cá.', 'Hấp cá đến khi thịt chín và tách thớ dễ dàng.']],
  ['Cá basa sốt dứa', 'lunch', 28, [['Cá basa', 150, 'g'], ['Dứa', 100, 'g'], ['Cà chua', 70, 'g']], [
    'Cắt dứa và cà chua thành miếng.', 'Áp chảo cá rồi gắp ra.', 'Nấu dứa và cà chua thành sốt rồi đun nhẹ cùng cá đến khi chín.']],
  ['Canh cà chua đậu phụ', 'dinner', 18, [['Đậu phụ', 1, 'bìa'], ['Cà chua', 150, 'g']], [
    'Cắt cà chua thành múi và đậu phụ thành khối.', 'Xào cà chua đến mềm.', 'Thêm nước, đun sôi rồi cho đậu phụ vào nấu.']],
  ['Bánh mì trứng áp chảo', 'breakfast', 12, [['Bánh mì', 1, 'cái'], ['Trứng gà', 2, 'quả']], [
    'Cắt bánh mì và nướng cho giòn mặt.', 'Đập trứng vào chảo và chiên đến khi chín.', 'Bày trứng vào bánh mì.']],
  ['Thịt ba chỉ kho dứa', 'dinner', 40, [['Thịt ba chỉ', 140, 'g'], ['Dứa', 80, 'g'], ['Nước mắm', 10, 'ml']], [
    'Cắt thịt ba chỉ và dứa thành miếng vừa ăn.', 'Áp chảo thịt cho săn rồi cho dứa và nước mắm.', 'Kho lửa nhỏ đến khi thịt chín mềm và nước kho sánh.']],

  ['Canh chua cá lóc', 'dinner', 35, [['Cá lóc', 250, 'g'], ['Cà chua', 100, 'g'], ['Dứa', 80, 'g'], ['Giá đỗ', 80, 'g'], ['Đậu bắp', 60, 'g'], ['Me', 15, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Rửa cá lóc, cắt khúc vừa ăn.', 'Nấu nước me với cà chua và dứa cho dậy mùi.', 'Cho cá vào nấu chín, thêm đậu bắp, giá đỗ rồi nêm nếm vừa ăn.']],
  ['Thịt kho trứng', 'dinner', 45, [['Thịt ba chỉ', 150, 'g'], ['Trứng gà', 2, 'quả'], ['Nước mắm', 10, 'ml']], [
    'Cắt thịt ba chỉ thành miếng vuông và ướp nước mắm.', 'Rang thịt cho vàng đều rồi thêm nước kho.', 'Cho trứng đã luộc vào kho lửa nhỏ đến khi thịt mềm và nước sánh.']],
  ['Cá lóc kho tộ', 'dinner', 35, [['Cá lóc', 250, 'g'], ['Nước mắm', 15, 'ml'], ['Hành tím', 20, 'g'], ['Ớt', 10, 'g']], [
    'Rửa và thấm khô cá lóc, cắt khúc.', 'Ướp cá với nước mắm, hành tím và ớt.', 'Kho cá lửa nhỏ đến khi thịt chín thấm gia vị.']],
  ['Gà kho gừng', 'dinner', 35, [['Đùi gà', 200, 'g'], ['Gừng', 15, 'g'], ['Nước mắm', 10, 'ml']], [
    'Chặt đùi gà thành miếng vừa ăn.', 'Thái sợi gừng và ướp cùng gà với nước mắm.', 'Kho gà lửa nhỏ đến khi chín mềm và sánh nước.']],
  ['Thịt bò xào cần tây', 'dinner', 20, [['Bắp bò', 150, 'g'], ['Cần tây', 100, 'g'], ['Tỏi', 10, 'g']], [
    'Thái bắp bò thành lát mỏng.', 'Cắt cần tây thành khúc và băm nhỏ tỏi.', 'Xào tỏi thơm rồi cho thịt bò và cần tây vào đảo nhanh trên lửa lớn.']],
  ['Tôm xào tỏi', 'dinner', 15, [['Tôm', 150, 'g'], ['Tỏi', 15, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Rửa tôm và để ráo.', 'Băm nhỏ tỏi, cắt hành lá thành khúc.', 'Phi thơm tỏi rồi xào tôm đến khi chuyển màu, thêm hành lá.']],
  ['Mực xào chua ngọt', 'dinner', 20, [['Mực', 150, 'g'], ['Dứa', 60, 'g'], ['Cà chua', 60, 'g'], ['Hành tây', 40, 'g']], [
    'Làm sạch mực và cắt miếng vừa ăn.', 'Cắt dứa, cà chua và hành tây thành miếng.', 'Xào mực vừa chín rồi thêm rau củ và đảo đều đến khi thấm vị.']],
  ['Cá hồi áp chảo', 'dinner', 15, [['Cá hồi', 150, 'g'], ['Chanh', 1, 'quả'], ['Dầu ăn', 10, 'ml']], [
    'Thấm khô cá hồi và nêm nhẹ hai mặt.', 'Làm nóng chảo với dầu ăn rồi áp chảo cá.', 'Lật mặt cá đến khi chín vàng đều, dùng kèm chanh.']],
  ['Nghêu hấp sả', 'dinner', 15, [['Nghêu', 300, 'g'], ['Sả', 40, 'g'], ['Ớt', 10, 'g']], [
    'Ngâm nghêu và rửa sạch vỏ.', 'Đập dập sả và cắt ớt thành lát.', 'Cho nghêu vào nồi cùng sả, ớt và ít nước, đậy nắp hấp đến khi vỏ mở.']],
  ['Cua xào me', 'dinner', 30, [['Cua', 250, 'g'], ['Me', 20, 'g'], ['Tỏi', 10, 'g']], [
    'Làm sạch cua và chặt miếng vừa ăn.', 'Hòa me với nước nóng để lấy nước cốt.', 'Phi thơm tỏi, xào cua chín rồi thêm nước me và đảo đến khi sánh.']],
  ['Rau muống xào tỏi', 'lunch', 10, [['Rau muống', 1, 'bó'], ['Tỏi', 15, 'g']], [
    'Nhặt và rửa rau muống, để ráo.', 'Đập dập và băm nhỏ tỏi.', 'Phi thơm tỏi rồi xào rau muống lửa lớn đến khi vừa chín.']],
  ['Canh mồng tơi tôm', 'lunch', 20, [['Rau mồng tơi', 1, 'bó'], ['Tôm', 80, 'g']], [
    'Nhặt và rửa sạch rau mồng tơi.', 'Rửa tôm và băm nhỏ.', 'Xào sơ tôm rồi thêm nước đun sôi, cho rau mồng tơi vào nấu chín.']],
  ['Canh bí xanh sườn', 'lunch', 30, [['Bí xanh', 200, 'g'], ['Sườn heo', 150, 'g']], [
    'Rửa sườn heo và chần sơ qua nước sôi.', 'Gọt vỏ bí xanh, cắt miếng vừa ăn.', 'Ninh sườn đến khi chín mềm rồi thêm bí xanh nấu đến khi bí chín.']],
  ['Cải thìa xào tỏi', 'lunch', 10, [['Cải thìa', 200, 'g'], ['Tỏi', 10, 'g']], [
    'Nhặt và rửa sạch cải thìa.', 'Băm nhỏ tỏi.', 'Phi thơm tỏi rồi xào cải thìa lửa lớn đến khi chín tới.']],
  ['Bắp cải xào thịt', 'lunch', 20, [['Bắp cải', 200, 'g'], ['Thịt ba chỉ', 80, 'g']], [
    'Thái bắp cải thành sợi vừa ăn.', 'Cắt thịt ba chỉ thành lát mỏng.', 'Xào thịt ba chỉ cho săn rồi cho bắp cải vào đảo đến khi chín.']],
  ['Cà tím nướng mỡ hành', 'dinner', 25, [['Cà tím', 200, 'g'], ['Hành lá', 0.5, 'bó'], ['Dầu ăn', 15, 'ml']], [
    'Rửa cà tím rồi nướng đến khi vỏ chín và ruột mềm.', 'Cắt hành lá thật nhỏ, trộn với dầu ăn đã đun nóng.', 'Rưới mỡ hành lên cà tím nướng và dùng khi còn nóng.']],
  ['Đậu que xào tỏi', 'lunch', 12, [['Đậu que', 150, 'g'], ['Tỏi', 10, 'g']], [
    'Tước xơ và rửa đậu que, cắt khúc.', 'Băm nhỏ tỏi.', 'Phi thơm tỏi rồi xào đậu que đến khi chín giòn.']],
  ['Nấm hương kho tiêu', 'dinner', 25, [['Nấm hương', 100, 'g'], ['Nước mắm', 10, 'ml'], ['Hành tím', 20, 'g']], [
    'Ngâm nấm hương cho nở rồi rửa sạch, cắt đôi.', 'Băm nhỏ hành tím và phi thơm.', 'Cho nấm vào kho với nước mắm và tiêu lửa nhỏ đến khi thấm vị.']],
  ['Đậu hũ chiên sả ớt', 'dinner', 15, [['Đậu phụ', 1, 'bìa'], ['Sả', 30, 'g'], ['Ớt', 10, 'g']], [
    'Cắt đậu phụ thành miếng vừa ăn.', 'Băm nhỏ sả và ớt.', 'Chiên đậu phụ vàng đều rồi xào cùng sả ớt cho thơm.']],
  ['Cháo gà hành lá', 'breakfast', 35, [['Gạo', 60, 'g'], ['Đùi gà', 100, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Vo gạo rồi đun với nước đến khi hạt gạo nở mềm.', 'Luộc đùi gà, xé nhỏ thịt và thái hành lá.', 'Cho thịt gà vào cháo, nêm vừa ăn rồi rắc hành lá.']],
  ['Cháo tôm bí đỏ', 'breakfast', 35, [['Gạo', 60, 'g'], ['Tôm', 80, 'g'], ['Bí đỏ', 150, 'g']], [
    'Vo gạo và nấu cháo đến khi hạt mềm.', 'Gọt vỏ bí đỏ, cắt hạt lựu và băm nhỏ tôm.', 'Cho bí đỏ và tôm vào cháo, nấu chín mềm rồi nêm vừa ăn.']],
  ['Cơm rang trứng', 'lunch', 15, [['Gạo', 80, 'g'], ['Trứng gà', 2, 'quả'], ['Hành lá', 0.25, 'bó']], [
    'Nấu cơm chín rồi để nguội bớt.', 'Đập trứng và đánh đều, cắt nhỏ hành lá.', 'Cho trứng vào chảo đảo sơ rồi thêm cơm, rang đến khi hạt cơm săn và thêm hành lá.']],
  ['Bún bò xào', 'lunch', 20, [['Bún', 150, 'g'], ['Bắp bò', 100, 'g'], ['Giá đỗ', 80, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Thái bắp bò thành lát mỏng và ướp nhẹ.', 'Trần bún qua nước sôi rồi để ráo.', 'Xào thịt bò chín tới, thêm bún, giá đỗ và hành lá đảo đều.']],
  ['Miến xào cua', 'dinner', 25, [['Miến', 80, 'g'], ['Cua', 150, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Ngâm miến cho mềm rồi cắt khúc ngắn.', 'Làm sạch cua và tách lấy thịt.', 'Xào thịt cua với miến đến khi chín đều, thêm hành lá.']],
  ['Bánh mì chả lụa', 'breakfast', 8, [['Bánh mì', 1, 'cái'], ['Chả lụa', 80, 'g']], [
    'Nướng bánh mì cho vỏ giòn và ruột nóng.', 'Cắt chả lụa thành lát vừa ăn.', 'Kẹp chả lụa vào bánh mì và dùng ngay.']],
  ['Sinh tố xoài', 'breakfast', 8, [['Xoài', 150, 'g'], ['Sữa tươi', 1, 'hộp']], [
    'Gọt vỏ xoài và cắt thịt quả thành miếng nhỏ.', 'Cho xoài cùng sữa tươi vào máy xay.', 'Xay nhuyễn đến khi mịn rồi rót ra ly.']],
  ['Trà gừng mật ong', 'breakfast', 10, [['Gừng', 15, 'g'], ['Mật ong', 20, 'ml'], ['Chanh', 1, 'quả']], [
    'Rửa gừng, thái lát mỏng.', 'Hãm gừng với nước nóng khoảng 5 phút.', 'Thêm mật ong và nước cốt chanh, khuấy đều rồi dùng ấm.']],
  ['Rau củ luộc', 'lunch', 20, [['Cà rốt', 100, 'g'], ['Su su', 150, 'g'], ['Bông cải trắng', 100, 'g']], [
    'Gọt vỏ cà rốt và su su, cắt miếng vừa ăn.', 'Tách bông cải trắng thành miếng nhỏ rồi rửa sạch.', 'Luộc rau củ đến khi chín mềm nhưng vẫn giữ màu tươi.']],
  ['Su su xào tỏi', 'lunch', 12, [['Su su', 200, 'g'], ['Tỏi', 10, 'g']], [
    'Gọt vỏ su su và thái lát vừa ăn.', 'Băm nhỏ tỏi.', 'Phi thơm tỏi rồi xào su su lửa lớn đến khi chín giòn.']],
  ['Mướp hương xào trứng', 'lunch', 15, [['Mướp hương', 150, 'g'], ['Trứng gà', 2, 'quả']], [
    'Gọt vỏ mướp hương và cắt miếng vừa ăn.', 'Đập trứng vào bát và đánh đều.', 'Xào mướp đến khi mềm rồi đổ trứng vào, đảo đến khi trứng chín.']],
  ['Mướp đắng xào trứng', 'lunch', 15, [['Mướp đắng', 150, 'g'], ['Trứng gà', 2, 'quả']], [
    'Rửa mướp đắng, bỏ ruột và thái lát mỏng.', 'Đập trứng và đánh đều.', 'Xào mướp đắng chín tới rồi đổ trứng vào đảo đều.']],
  ['Cá chẽm hấp gừng', 'dinner', 25, [['Cá chẽm', 250, 'g'], ['Gừng', 20, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Làm sạch cá chẽm và khứa vài đường trên thân.', 'Thái sợi gừng, cắt hành lá thành khúc rồi xếp lên cá.', 'Hấp cá đến khi thịt chín trắng và dễ tách xương.']],
  ['Thịt kho măng tươi', 'dinner', 40, [['Thịt ba chỉ', 120, 'g'], ['Măng tươi', 150, 'g'], ['Nước mắm', 10, 'ml']], [
    'Luộc măng tươi qua nước sôi rồi cắt miếng vừa ăn.', 'Cắt thịt ba chỉ và ướp với nước mắm.', 'Kho thịt cùng măng lửa nhỏ đến khi cả hai chín mềm, thấm vị.']],
  ['Canh nghêu rau ngót', 'lunch', 20, [['Nghêu', 200, 'g'], ['Rau ngót', 100, 'g']], [
    'Ngâm nghêu cho nhả cát rồi rửa sạch.', 'Nhặt và rửa rau ngót, vò nhẹ cho mềm.', 'Nấu nghêu với nước đến khi vỏ mở rồi thêm rau ngót nấu chín.']],
  ['Sườn xào chua ngọt', 'dinner', 25, [['Sườn heo', 200, 'g'], ['Dứa', 60, 'g'], ['Cà chua', 60, 'g'], ['Hành tây', 40, 'g']], [
    'Chặt sườn heo thành miếng vừa ăn rồi ướp nhẹ.', 'Cắt dứa, cà chua và hành tây thành miếng.', 'Xào sườn chín vàng rồi thêm rau củ, đảo đến khi sánh sốt chua ngọt.']],
  ['Bò kho cà rốt', 'dinner', 50, [['Bắp bò', 180, 'g'], ['Cà rốt', 100, 'g'], ['Hành tây', 50, 'g']], [
    'Cắt bắp bò thành khối vuông và ướp sơ.', 'Gọt vỏ cà rốt, cắt khúc; thái hành tây.', 'Ninh thịt bò đến khi mềm rồi thêm cà rốt, hành tây nấu chín.']],
  ['Tôm rang thịt ba chỉ', 'dinner', 20, [['Tôm', 120, 'g'], ['Thịt ba chỉ', 80, 'g'], ['Nước mắm', 10, 'ml']], [
    'Rửa tôm và để ráo; cắt thịt ba chỉ thành miếng nhỏ.', 'Rang thịt ba chỉ cho ra bớt mỡ.', 'Cho tôm vào rang cùng thịt đến khi chín đỏ, nêm nước mắm vừa ăn.']],
  ['Trứng chiên nấm hương', 'breakfast', 12, [['Trứng gà', 2, 'quả'], ['Nấm hương', 60, 'g']], [
    'Ngâm nấm hương cho nở, rửa sạch và thái lát.', 'Đập trứng vào bát, đánh đều với nấm.', 'Đổ hỗn hợp vào chảo chiên đến khi hai mặt vàng đều.']],
  ['Cá nục kho tiêu', 'dinner', 30, [['Cá nục', 200, 'g'], ['Nước mắm', 15, 'ml'], ['Hành tím', 20, 'g']], [
    'Làm sạch cá nục và thấm khô.', 'Ướp cá với nước mắm, hành tím băm và tiêu.', 'Kho cá lửa nhỏ đến khi thịt chín thấm gia vị.']],
  ['Đậu hũ non sốt cà', 'lunch', 15, [['Đậu phụ', 1, 'bìa'], ['Cà chua', 120, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Cắt đậu phụ thành miếng vừa ăn.', 'Băm nhỏ cà chua và thái hành lá.', 'Nấu cà chua thành sốt sánh rồi cho đậu phụ vào đun nhẹ, rắc hành lá.']],
  ['Nui xào bò', 'dinner', 20, [['Nui', 100, 'g'], ['Bắp bò', 100, 'g'], ['Cà chua', 60, 'g']], [
    'Luộc nui đến khi chín mềm rồi để ráo.', 'Thái bắp bò thành lát mỏng, cắt cà chua thành múi.', 'Xào thịt bò và cà chua rồi thêm nui vào đảo đều.']],
  ['Măng tây xào tôm', 'dinner', 15, [['Măng tây', 150, 'g'], ['Tôm', 100, 'g']], [
    'Rửa măng tây, cắt bỏ phần gốc và cắt khúc.', 'Rửa tôm và để ráo.', 'Xào tôm chín đỏ rồi thêm măng tây, đảo nhanh đến khi chín giòn.']],
  ['Nấm bào ngư xào sả ớt', 'lunch', 12, [['Nấm bào ngư', 150, 'g'], ['Sả', 20, 'g'], ['Ớt', 10, 'g']], [
    'Xé nấm bào ngư thành miếng vừa ăn, rửa sạch.', 'Băm nhỏ sả và ớt.', 'Xào sả ớt cho thơm rồi cho nấm vào xào đến khi chín mềm.']],
  ['Cải xoong xào tỏi', 'lunch', 10, [['Cải xoong', 150, 'g'], ['Tỏi', 10, 'g']], [
    'Nhặt và rửa sạch cải xoong.', 'Băm nhỏ tỏi.', 'Phi thơm tỏi rồi xào cải xoong lửa lớn đến khi chín tới.']],
  ['Canh rau dền thịt xay', 'lunch', 20, [['Rau dền', 150, 'g'], ['Thịt xay', 80, 'g']], [
    'Nhặt và rửa sạch rau dền.', 'Xào sơ thịt xay cho săn.', 'Thêm nước đun sôi rồi cho rau dền vào nấu chín, nêm vừa ăn.']],
  ['Cá rô đồng kho tộ', 'dinner', 25, [['Cá rô đồng', 200, 'g'], ['Nước mắm', 15, 'ml'], ['Hành tím', 20, 'g']], [
    'Làm sạch cá rô đồng và thấm khô.', 'Ướp cá với nước mắm và hành tím băm.', 'Kho cá lửa nhỏ đến khi thịt chín thấm vị.']],
  ['Ếch xào sả ớt', 'dinner', 20, [['Ếch', 200, 'g'], ['Sả', 30, 'g'], ['Ớt', 10, 'g']], [
    'Làm sạch ếch, chặt miếng vừa ăn và ướp nhẹ.', 'Băm nhỏ sả và ớt.', 'Phi thơm sả ớt rồi xào ếch lửa lớn đến khi chín.']],
  ['Xôi đậu xanh', 'breakfast', 30, [['Gạo nếp', 100, 'g'], ['Đậu xanh', 50, 'g']], [
    'Ngâm gạo nếp và đậu xanh vài giờ rồi rửa sạch.', 'Trộn đều gạo nếp với đậu xanh.', 'Hấp đến khi hạt gạo dẻo và đậu xanh chín mềm.']],
  ['Cháo yến mạch sữa tươi', 'breakfast', 10, [['Yến mạch', 50, 'g'], ['Sữa tươi', 1, 'hộp']], [
    'Cho yến mạch vào nồi với sữa tươi.', 'Đun lửa nhỏ và khuấy đều đến khi yến mạch nở mềm.', 'Tắt bếp và dùng cháo khi còn ấm.']],
  ['Sữa chua trái cây', 'breakfast', 5, [['Sữa chua', 1, 'hộp'], ['Dâu tây', 80, 'g'], ['Chuối', 1, 'quả']], [
    'Rửa dâu tây và thái lát.', 'Gọt vỏ chuối rồi cắt lát.', 'Cho sữa chua ra ly hoặc bát, xếp dâu tây và chuối lên trên.']],
];

const CRISPER = new Set([
  'Cà chua', 'Cà rốt', 'Bí đỏ', 'Bí xanh', 'Cà tím', 'Bắp cải', 'Rau cải', 'Cải thìa', 'Rau muống',
  'Hành lá', 'Hành tím', 'Hành tây', 'Tỏi', 'Gừng', 'Sả', 'Ớt', 'Nấm hương', 'Chanh', 'Dứa', 'Xoài',
  'Chuối', 'Dâu tây', 'Đậu bắp', 'Đậu que', 'Giá đỗ', 'Cần tây', 'Rau ngót', 'Rau dền', 'Rau mồng tơi',
  'Măng tây', 'Măng tươi', 'Su su', 'Mướp hương', 'Mướp đắng', 'Bông cải trắng', 'Nấm bào ngư', 'Cải xoong',
]);
const PANTRY = new Set(['Me', 'Gạo', 'Gạo nếp', 'Đậu xanh', 'Bún', 'Miến', 'Mì sợi', 'Nui', 'Yến mạch', 'Bánh mì', 'Nước mắm', 'Dầu ăn', 'Mật ong']);
const locationFor = (name) => (CRISPER.has(name) ? 'crisper' : PANTRY.has(name) ? 'pantry_shelf' : 'chill');

function stableKey(...parts) {
  const hash = createHash('sha256');
  for (const part of parts) hash.update(part);
  const hex = hash.digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

async function list(path, query = {}) {
  const items = [];
  let cursor;
  do {
    const page = await must('GET', path, { query: { ...query, limit: '100', ...(cursor ? { cursor } : {}) } });
    items.push(...(page.items ?? page));
    cursor = page.nextCursor;
  } while (cursor);
  return items;
}

async function attachImage(purpose, target, file) {
  const bytes = await readFile(new URL(`./demo-food-images/${file}.jpg`, import.meta.url));
  const key = stableKey('demo-food-image-v1:', purpose, target, bytes);
  const grant = await must('POST', '/media/upload-urls', {
    key, body: { purpose, targetId: target, contentType: 'image/jpeg', size: bytes.length },
  });
  let download = await call('GET', `/media/${grant.objectId}`);
  if (download.status !== 200) {
    const uploaded = await fetch(grant.uploadUrl, { method: 'PUT', headers: grant.headers, body: bytes });
    if (!uploaded.ok) throw new Error(`PUT ảnh ${file} HTTP ${uploaded.status}`);
    await must('POST', `/media/${grant.objectId}/complete`, { key: stableKey('complete:', grant.objectId) });
    download = await call('GET', `/media/${grant.objectId}`);
  }
  if (download.status !== 200) throw new Error(`Không mở được ảnh ${file}`);
  const downloaded = await fetch(download.json.data.downloadUrl);
  const data = new Uint8Array(await downloaded.arrayBuffer());
  if (!downloaded.ok || data[0] !== 0xff || data[1] !== 0xd8) throw new Error(`Ảnh ${file} chưa đọc được từ kho media`);
  return grant.objectId;
}

function recipeInput(recipe, name, imageObjectId) {
  const { servings, mealSlot, cookMinutes, steps, notes, ingredients } = recipe;
  return { name, servings, mealSlot, cookMinutes, steps, notes, ingredients, ...(imageObjectId ? { imageObjectId } : {}) };
}

await login(process.env.DEMO_ADMIN_EMAIL ?? 'admin@example.com', process.env.DEMO_ADMIN_PASSWORD);
const catalog = await must('GET', '/catalog');
const units = new Map(catalog.units.map(({ name, id }) => [name, id]));
const foods = new Map((await list('/admin/foods')).filter(food => food.scope === 'global' && food.status === 'active').map(food => [food.name, food]));
const recipeNames = new Set(recipes.map(([name]) => name));
const foodHints = new Map();
for (const [, , , lines] of recipes) for (const [name, , unit] of lines) if (!foodHints.has(name)) foodHints.set(name, unit);
for (const name of photos.keys()) if (!recipeNames.has(name) && !foodHints.has(name)) foodHints.set(name, 'g');
for (const unit of new Set(foodHints.values())) {
  if (units.has(unit)) continue;
  const created = await must('POST', '/admin/units', {
    key: stableKey('demo-cooking-unit:', unit),
    body: { name: unit, dimension: 'count', factorToBase: 1 },
  });
  units.set(unit, created.id);
  console.log(`Đơn vị mẫu ${unit}`);
}
const vegCategory = foods.get('Cà chua')?.category_id ?? foods.get('Rau cải')?.category_id;
const otherCategory = foods.get('Cá lóc')?.category_id ?? foods.get('Đậu phụ')?.category_id ?? vegCategory;
for (const [name, unit] of foodHints) {
  if (foods.has(name)) continue;
  const created = await must('POST', '/admin/foods', {
    key: stableKey('demo-cooking:', name),
    body: {
      name,
      categoryId: CRISPER.has(name) ? vegCategory : otherCategory,
      defaultUnitId: units.get(unit) ?? units.get('g'),
      defaultLocation: locationFor(name),
    },
  });
  foods.set(name, created);
  console.log(`Thực phẩm mẫu ${name}`);
}
for (const [name, file] of photos) {
  const food = foods.get(name);
  if (food) console.log(`Ảnh nguyên liệu ${name} · ${await attachImage('food', food.id, file)}`);
}

const templates = new Map((await list(templatePath)).map(recipe => [recipe.name, recipe]));
for (const [name, mealSlot, cookMinutes, lines, steps] of recipes) {
  let recipe = templates.get(name);
  if (!recipe) {
    const ingredients = lines.map(([food, quantity, unit]) => {
      const foodId = foods.get(food)?.id;
      const unitId = units.get(unit);
      if (!foodId || !unitId) throw new Error(`Thiếu danh mục ${food} hoặc đơn vị ${unit}`);
      return { foodId, unitId, quantity };
    });
    recipe = await must('POST', templatePath, {
      key: stableKey('demo-template-v1:', name),
      body: { name, servings: 1, mealSlot, cookMinutes, steps, ingredients, status: 'published' },
    });
    console.log(`Công thức mẫu ${name}`);
  }
  if (recipe.status === 'published' && shouldAttach(recipe.imageObjectId) && photos.has(name)) {
    const image = await attachImage('recipe', recipe.id, photos.get(name));
    await must('PUT', `${templatePath}/${recipe.id}`, {
      ifMatch: recipe.version, body: { ...recipeInput(recipe, name, image), status: recipe.status },
    });
  }
}

await login();
for (const space of await list('/spaces')) {
  const pantry = await must('GET', `/spaces/${space.id}/lots/summary`);
  for (const food of pantry.groups) {
    if (!shouldAttach(food.imageObjectId) || !photos.has(food.name) || foods.get(food.name)?.id === food.foodId) continue;
    await attachImage('food', food.foodId, photos.get(food.name));
  }
  const path = `/spaces/${space.id}/recipes`;
  for (const recipe of await list(path, { source: 'space' })) {
    const name = recipe.name.replace(/ · Demo clip$/, '');
    if (!photos.has(name) || (!shouldAttach(recipe.imageObjectId) && name === recipe.name)) continue;
    const image = shouldAttach(recipe.imageObjectId) ? await attachImage('recipe', recipe.id, photos.get(name)) : recipe.imageObjectId;
    const updated = await must('PUT', `${path}/${recipe.id}`, {
      ifMatch: recipe.version, body: recipeInput(recipe, name, image),
    });
    if (updated.name !== name || updated.imageObjectId !== image) throw new Error(`Chưa cập nhật món ${name}`);
    console.log(`Ảnh món ${name} · ${updated.id}`);
  }
}
