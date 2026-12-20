#!/usr/bin/env node
// Dev/staging only. Uses the seeded admin and demo member through the regular API.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { call, login } from './interactive/lib.mjs';

const templatePath = '/admin/recipe-templates';
const replaceImages = new Set((process.env.DEMO_REPLACE_IMAGE_IDS ?? '').split(',').filter(Boolean));
const refreshPhotos = process.env.DEMO_REFRESH_PHOTOS === '1';
const shouldAttach = (id) => refreshPhotos || !id || replaceImages.has(id);
const photoManifest = JSON.parse(await readFile(new URL('./demo-food-images/photos.json', import.meta.url), 'utf8'));
const photos = new Map(Object.entries(photoManifest).map(([name, meta]) => [name, meta.file]));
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

  ['Bánh xèo tôm thịt', 'dinner', 30, [['Bột gạo', 100, 'g'], ['Nghệ', 5, 'g'], ['Tôm', 100, 'g'], ['Thịt ba chỉ', 80, 'g'], ['Giá đỗ', 80, 'g'], ['Hẹ', 50, 'g'], ['Dừa', 50, 'g']], [
    'Pha bột gạo với nước, nghệ và nước cốt dừa.', 'Xào sơ tôm, thịt ba chỉ, giá đỗ và hẹ.', 'Đổ bột vào chảo nóng, thêm nhân rồi gập đôi bánh khi chín giòn.']],
  ['Bún riêu cua', 'lunch', 35, [['Bún', 150, 'g'], ['Cua', 200, 'g'], ['Cà chua', 100, 'g'], ['Đậu phụ', 1, 'bìa'], ['Giấm', 10, 'ml'], ['Hành tím', 20, 'g']], [
    'Làm sạch cua, giã lấy nước rồi lọc bỏ bã.', 'Đun nước cua với giấm đến khi thịt cua nổi thành gạch.', 'Phi hành tím, xào cà chua rồi cho vào nồi nước dùng cùng đậu phụ, ăn với bún.']],
  ['Cá ngừ sốt cà', 'dinner', 20, [['Cá ngừ', 180, 'g'], ['Cà chua', 100, 'g'], ['Hành tây', 40, 'g']], [
    'Thấm khô cá ngừ và cắt miếng vừa ăn.', 'Băm nhỏ cà chua, thái hành tây.', 'Xào hành tây thơm rồi thêm cà chua nấu thành sốt, cho cá vào đun chín mềm.']],
  ['Cá trắm kho riềng', 'dinner', 35, [['Cá trắm', 200, 'g'], ['Riềng', 20, 'g'], ['Nước mắm', 15, 'ml']], [
    'Làm sạch cá trắm, cắt khúc và thấm khô.', 'Thái riềng thành lát mỏng, ướp cá với nước mắm.', 'Xếp riềng dưới nồi, đặt cá lên trên rồi kho lửa nhỏ đến khi thấm vị.']],
  ['Lươn xào nghệ', 'dinner', 20, [['Lươn', 200, 'g'], ['Nghệ', 10, 'g'], ['Hành tím', 20, 'g']], [
    'Làm sạch lươn, cắt khúc vừa ăn.', 'Giã nhỏ nghệ và hành tím.', 'Phi thơm nghệ, hành rồi xào lươn lửa lớn đến khi chín vàng.']],
  ['Bạch tuộc nướng sa tế', 'dinner', 20, [['Bạch tuộc', 200, 'g'], ['Sa tế', 20, 'g'], ['Tỏi', 10, 'g']], [
    'Rửa sạch bạch tuộc và cắt miếng vừa ăn.', 'Trộn bạch tuộc với sa tế và tỏi băm.', 'Nướng đến khi bạch tuộc chín săn và dậy mùi thơm.']],
  ['Sò huyết xào rau răm', 'dinner', 15, [['Sò huyết', 300, 'g'], ['Rau răm', 50, 'g'], ['Tỏi', 10, 'g']], [
    'Rửa sạch sò huyết và để ráo.', 'Nhặt rau răm, băm nhỏ tỏi.', 'Xào tỏi thơm rồi cho sò huyết vào đảo lửa lớn, thêm rau răm khi sò mở vỏ.']],
  ['Sò điệp áp chảo bơ tỏi', 'dinner', 15, [['Sò điệp', 200, 'g'], ['Bơ lạt', 15, 'g'], ['Tỏi', 10, 'g']], [
    'Rửa sạch sò điệp và thấm khô.', 'Đun chảy bơ lạt rồi phi thơm tỏi băm.', 'Áp chảo sò điệp mỗi mặt đến khi vàng đều.']],
  ['Tôm hùm nướng phô mai', 'dinner', 25, [['Tôm hùm', 400, 'g'], ['Phô mai', 50, 'g'], ['Bơ lạt', 15, 'g']], [
    'Chẻ đôi tôm hùm và làm sạch phần đầu.', 'Phết bơ lạt tan chảy lên thịt tôm.', 'Rắc phô mai bào rồi nướng đến khi phô mai vàng và tôm chín.']],
  ['Chả cá nướng nghệ', 'dinner', 15, [['Chả cá', 200, 'g'], ['Nghệ', 10, 'g'], ['Hành lá', 0.25, 'bó']], [
    'Thái chả cá thành miếng vừa ăn.', 'Giã nhỏ nghệ, trộn đều với chả cá.', 'Nướng chả cá đến khi vàng thơm rồi rắc hành lá.']],
  ['Thịt vai kho tiêu', 'dinner', 35, [['Thịt vai', 180, 'g'], ['Nước mắm', 15, 'ml'], ['Tiêu', 5, 'g']], [
    'Cắt thịt vai thành miếng vuông vừa ăn.', 'Ướp thịt với nước mắm và tiêu.', 'Kho lửa nhỏ đến khi thịt mềm và nước kho sánh lại.']],
  ['Cánh gà chiên mắm', 'dinner', 20, [['Cánh gà', 250, 'g'], ['Nước mắm', 15, 'ml'], ['Tỏi', 10, 'g'], ['Đường', 10, 'g']], [
    'Rửa cánh gà và thấm khô.', 'Pha nước mắm với đường và tỏi băm.', 'Chiên cánh gà vàng đều rồi đảo nhanh với hỗn hợp mắm đến khi keo lại.']],
  ['Thịt xông khói xào bắp cải', 'lunch', 15, [['Thịt xông khói', 100, 'g'], ['Bắp cải', 150, 'g']], [
    'Cắt thịt xông khói thành miếng nhỏ.', 'Thái bắp cải thành sợi vừa ăn.', 'Xào thịt xông khói cho thơm rồi thêm bắp cải đảo đến khi chín.']],
  ['Gan heo xào hành tây', 'dinner', 15, [['Gan heo', 150, 'g'], ['Hành tây', 80, 'g'], ['Tiêu', 3, 'g']], [
    'Thái gan heo thành lát mỏng và ướp tiêu.', 'Cắt hành tây thành múi vừa ăn.', 'Xào gan lửa lớn cho săn rồi thêm hành tây đảo đến khi chín tới.']],
  ['Trứng muối chiên hành', 'breakfast', 10, [['Trứng muối', 2, 'quả'], ['Hành lá', 0.25, 'bó'], ['Dầu ăn', 10, 'ml']], [
    'Đập trứng muối vào bát và đánh đều.', 'Thái nhỏ hành lá rồi trộn vào trứng.', 'Đổ trứng vào chảo dầu nóng, chiên đến khi chín vàng hai mặt.']],
  ['Thịt cừu áp chảo', 'dinner', 20, [['Thịt cừu', 200, 'g'], ['Bơ lạt', 15, 'g'], ['Tỏi', 10, 'g'], ['Chanh', 1, 'quả']], [
    'Thấm khô thịt cừu và nêm nhẹ hai mặt.', 'Đun chảy bơ lạt với tỏi đập dập.', 'Áp chảo thịt cừu đến khi chín vừa ý, dùng kèm chanh.']],
  ['Chè đậu đen', 'breakfast', 30, [['Đậu đen', 100, 'g'], ['Đường', 40, 'g'], ['Dừa', 40, 'g']], [
    'Ngâm đậu đen vài giờ rồi rửa sạch.', 'Nấu đậu đến khi mềm rồi thêm đường.', 'Múc chè ra bát và rưới nước cốt dừa lên trên.']],
  ['Chè đậu trắng', 'breakfast', 30, [['Đậu trắng', 100, 'g'], ['Đường', 40, 'g'], ['Dừa', 40, 'g']], [
    'Ngâm đậu trắng cho nở rồi rửa sạch.', 'Nấu đậu đến khi chín mềm, thêm đường vừa ngọt.', 'Rưới nước cốt dừa lên bát chè trước khi dùng.']],
  ['Sữa đậu nành', 'breakfast', 15, [['Đậu nành', 100, 'g'], ['Đường', 20, 'g']], [
    'Ngâm đậu nành vài giờ rồi rửa sạch.', 'Xay đậu với nước rồi lọc bỏ bã.', 'Đun sôi nước đậu, thêm đường và khuấy đều.']],
  ['Lạc rang muối', 'breakfast', 10, [['Lạc', 150, 'g'], ['Muối', 5, 'g']], [
    'Nhặt bỏ hạt lạc hỏng rồi rửa sạch.', 'Rang lạc lửa nhỏ đến khi chín vàng đều.', 'Trộn muối vào lạc rang khi còn nóng.']],
  ['Chè hạt sen nhãn', 'breakfast', 30, [['Hạt sen', 80, 'g'], ['Nhãn', 100, 'g'], ['Đường', 30, 'g']], [
    'Rửa hạt sen và nấu đến khi chín mềm.', 'Bóc vỏ nhãn, tách lấy thịt quả.', 'Thêm đường và nhãn vào nồi hạt sen, đun sôi nhẹ rồi tắt bếp.']],
  ['Đậu lăng hầm cà rốt', 'lunch', 30, [['Đậu lăng', 100, 'g'], ['Cà rốt', 80, 'g'], ['Hành tây', 40, 'g']], [
    'Rửa đậu lăng và để ráo.', 'Cắt cà rốt, hành tây thành hạt lựu.', 'Xào hành tây rồi thêm đậu lăng, cà rốt và nước, hầm đến khi mềm.']],
  ['Cháo đậu gà', 'breakfast', 30, [['Đậu gà', 80, 'g'], ['Gạo', 50, 'g']], [
    'Ngâm đậu gà cho nở rồi rửa sạch.', 'Vo gạo rồi cho vào nồi cùng đậu gà.', 'Nấu lửa nhỏ, khuấy đều đến khi cháo và đậu chín mềm.']],
  ['Muối mè', 'breakfast', 5, [['Hạt mè', 80, 'g'], ['Muối', 10, 'g']], [
    'Rang hạt mè lửa nhỏ đến khi thơm vàng.', 'Rang muối cho khô và giã nhỏ.', 'Trộn đều hạt mè với muối rồi bảo quản trong lọ kín.']],
  ['Mì gói xào trứng', 'breakfast', 10, [['Mì gói', 1, 'gói'], ['Trứng gà', 2, 'quả'], ['Hành lá', 0.25, 'bó']], [
    'Trụng mì gói với nước sôi rồi để ráo.', 'Đập trứng vào bát, đánh đều cùng hành lá thái nhỏ.', 'Cho mì và trứng vào chảo xào đến khi trứng chín và mì thơm.']],
  ['Bánh tráng nướng', 'breakfast', 10, [['Bánh tráng', 2, 'cái'], ['Trứng gà', 1, 'quả'], ['Hành lá', 0.25, 'bó'], ['Sa tế', 10, 'g']], [
    'Phết sa tế lên mặt bánh tráng.', 'Đập trứng lên bánh và rải hành lá thái nhỏ.', 'Nướng bánh đến khi trứng chín, bánh giòn.']],
  ['Bánh mì bơ tỏi', 'breakfast', 10, [['Bánh mì', 1, 'cái'], ['Bơ lạt', 20, 'g'], ['Tỏi', 10, 'g']], [
    'Để bơ lạt mềm ở nhiệt độ phòng.', 'Băm nhỏ tỏi rồi trộn đều với bơ.', 'Phết bơ tỏi lên bánh mì và nướng đến khi vàng giòn.']],
  ['Ly kem trái cây', 'breakfast', 5, [['Kem tươi', 100, 'ml'], ['Dâu tây', 80, 'g'], ['Việt quất', 50, 'g']], [
    'Rửa sạch dâu tây và việt quất.', 'Thái dâu tây thành lát mỏng.', 'Múc kem tươi ra ly rồi thêm trái cây lên trên.']],
  ['Nộm rau muống', 'lunch', 15, [['Rau muống', 1, 'bó'], ['Giấm', 15, 'ml'], ['Đường', 10, 'g'], ['Lạc', 30, 'g']], [
    'Nhặt rau muống, chần sơ rồi vớt ra để ráo.', 'Pha giấm với đường và ít nước.', 'Trộn rau muống với nước trộn và rắc lạc rang giã dập.']],
  ['Trà táo quế', 'breakfast', 10, [['Táo', 150, 'g'], ['Quế', 5, 'g'], ['Đường', 10, 'g']], [
    'Rửa táo và thái lát mỏng.', 'Cho táo, quế và đường vào nước sôi.', 'Hãm khoảng 5 phút rồi lọc lấy nước uống ấm.']],
  ['Thịt kho ngũ vị', 'dinner', 40, [['Thịt ba chỉ', 150, 'g'], ['Hoa hồi', 3, 'g'], ['Quế', 3, 'g'], ['Nước mắm', 15, 'ml']], [
    'Cắt thịt ba chỉ thành miếng vuông.', 'Ướp thịt với nước mắm, hoa hồi và quế.', 'Kho lửa nhỏ đến khi thịt mềm và thơm mùi gia vị.']],
  ['Gà nướng đinh hương', 'dinner', 35, [['Đùi gà', 250, 'g'], ['Đinh hương', 3, 'g'], ['Hoa hồi', 3, 'g'], ['Nước mắm', 15, 'ml']], [
    'Khứa nhẹ đùi gà rồi ướp với nước mắm.', 'Giã đinh hương, hoa hồi rồi xoa đều lên gà.', 'Nướng gà đến khi da vàng giòn và thịt chín bên trong.']],
  ['Cà ri gà', 'dinner', 35, [['Đùi gà', 250, 'g'], ['Bột cà ri', 20, 'g'], ['Khoai tây', 150, 'g'], ['Cà rốt', 100, 'g'], ['Dừa', 80, 'g']], [
    'Chặt đùi gà thành miếng vừa ăn, cắt khoai tây và cà rốt thành khối.', 'Phi thơm bột cà ri rồi cho gà vào đảo săn.', 'Thêm nước cốt dừa, khoai tây, cà rốt và hầm đến khi mềm.']],
  ['Tôm rim ớt bột', 'dinner', 15, [['Tôm', 180, 'g'], ['Ớt bột', 5, 'g'], ['Tỏi', 10, 'g']], [
    'Rửa tôm và để ráo.', 'Phi thơm tỏi với ớt bột.', 'Cho tôm vào rim lửa nhỏ đến khi thấm màu và chín săn.']],
  ['Sườn nướng sốt BBQ', 'dinner', 30, [['Sườn heo', 250, 'g'], ['Sốt BBQ', 30, 'ml'], ['Mật ong', 15, 'ml']], [
    'Rửa sườn heo và thấm khô.', 'Trộn sốt BBQ với mật ong rồi ướp sườn.', 'Nướng sườn đến khi chín vàng, phết thêm sốt trong lúc nướng.']],
  ['Cá hồi sốt mù tạt', 'dinner', 15, [['Cá hồi', 180, 'g'], ['Mù tạt', 15, 'g'], ['Chanh', 1, 'quả']], [
    'Thấm khô cá hồi và nêm nhẹ.', 'Trộn mù tạt với nước cốt chanh thành sốt.', 'Áp chảo cá hồi chín vàng rồi rưới sốt mù tạt lên trên.']],
  ['Tỏi tây xào thịt bò', 'dinner', 15, [['Tỏi tây', 150, 'g'], ['Bắp bò', 120, 'g']], [
    'Rửa tỏi tây và cắt khúc vừa ăn.', 'Thái bắp bò thành lát mỏng theo thớ.', 'Xào thịt bò lửa lớn cho săn rồi thêm tỏi tây đảo đến khi chín tới.']],
  ['Nước ép rau má', 'breakfast', 8, [['Rau má', 100, 'g'], ['Đường', 10, 'g']], [
    'Nhặt và rửa sạch rau má.', 'Xay rau má với nước rồi lọc bỏ bã.', 'Thêm đường khuấy đều và dùng kèm đá nếu thích.']],
  ['Trứng chiên tía tô', 'breakfast', 10, [['Trứng gà', 2, 'quả'], ['Tía tô', 20, 'g']], [
    'Rửa tía tô và thái nhỏ.', 'Đập trứng vào bát, đánh đều với tía tô.', 'Chiên trứng đến khi chín vàng hai mặt.']],
  ['Vịt xào rau răm', 'dinner', 25, [['Thịt vịt', 200, 'g'], ['Rau răm', 40, 'g'], ['Hành tím', 20, 'g']], [
    'Chặt thịt vịt thành miếng vừa ăn.', 'Phi thơm hành tím rồi xào thịt vịt săn lại.', 'Thêm rau răm thái nhỏ, đảo đều đến khi vịt chín thơm.']],
  ['Cà pháo muối chua', 'lunch', 15, [['Cà pháo', 200, 'g'], ['Giấm', 20, 'ml'], ['Đường', 15, 'g'], ['Tỏi', 10, 'g'], ['Ớt', 10, 'g']], [
    'Rửa cà pháo, cắt cuống và để thật ráo.', 'Pha giấm với đường, tỏi băm và ớt thái lát.', 'Cho cà pháo vào lọ, đổ ngập nước giấm và để 1–2 ngày cho chua giòn.']],
  ['Canh củ sen sườn', 'lunch', 35, [['Củ sen', 150, 'g'], ['Sườn heo', 150, 'g']], [
    'Rửa sườn heo và chần sơ qua nước sôi.', 'Gọt vỏ củ sen, cắt lát dày vừa ăn.', 'Ninh sườn đến khi mềm rồi thêm củ sen nấu chín, nêm vừa ăn.']],
  ['Canh khoai từ sườn', 'lunch', 30, [['Khoai từ', 150, 'g'], ['Sườn heo', 150, 'g']], [
    'Gọt vỏ khoai từ, cắt miếng vừa ăn.', 'Chần sườn heo rồi ninh đến khi mềm.', 'Cho khoai từ vào nấu đến khi chín bở, nêm vừa ăn.']],
  ['Bắp non xào tôm', 'lunch', 15, [['Bắp non', 150, 'g'], ['Tôm', 100, 'g']], [
    'Rửa bắp non và cắt khúc nếu cần.', 'Rửa tôm và để ráo.', 'Xào tôm chín đỏ rồi thêm bắp non, đảo đến khi chín giòn.']],
  ['Đậu đũa xào tỏi', 'lunch', 12, [['Đậu đũa', 150, 'g'], ['Tỏi', 10, 'g']], [
    'Rửa đậu đũa, cắt khúc vừa ăn.', 'Băm nhỏ tỏi.', 'Phi thơm tỏi rồi xào đậu đũa lửa lớn đến khi chín tới.']],
  ['Nước ép cà rốt táo', 'breakfast', 8, [['Cà rốt', 100, 'g'], ['Táo', 100, 'g']], [
    'Gọt vỏ cà rốt và rửa sạch táo.', 'Cắt nhỏ cà rốt, táo rồi cho vào máy xay.', 'Xay nhuyễn, lọc lấy nước và dùng ngay.']],
  ['Salad trái cây', 'breakfast', 10, [['Táo', 80, 'g'], ['Nho', 80, 'g'], ['Lê', 80, 'g'], ['Kiwi', 80, 'g'], ['Sữa chua', 1, 'hộp']], [
    'Rửa sạch táo, nho, lê và kiwi.', 'Cắt táo, lê, kiwi thành miếng vừa ăn, nho cắt đôi.', 'Cho trái cây ra bát và rưới sữa chua lên trên.']],
  ['Sinh tố mãng cầu', 'breakfast', 8, [['Mãng cầu', 150, 'g'], ['Sữa tươi', 1, 'hộp']], [
    'Bóc vỏ mãng cầu, bỏ hạt và lấy phần thịt quả.', 'Cho thịt quả vào máy xay cùng sữa tươi.', 'Xay nhuyễn đến khi mịn rồi rót ra ly.']],
  ['Sinh tố sầu riêng', 'breakfast', 8, [['Sầu riêng', 100, 'g'], ['Sữa tươi', 1, 'hộp']], [
    'Tách lấy cơm sầu riêng và bỏ hạt.', 'Cho cơm sầu riêng cùng sữa tươi vào máy xay.', 'Xay nhuyễn đến khi mịn rồi thưởng thức lạnh.']],
  ['Canh hẹ đậu phụ', 'lunch', 15, [['Hẹ', 100, 'g'], ['Đậu phụ', 1, 'bìa']], [
    'Rửa sạch hẹ và cắt khúc.', 'Cắt đậu phụ thành miếng vuông nhỏ.', 'Đun nước sôi, cho đậu phụ vào nấu rồi thêm hẹ, nêm vừa ăn.']],
  ['Bò xào kinh giới', 'dinner', 15, [['Bắp bò', 150, 'g'], ['Kinh giới', 30, 'g']], [
    'Thái bắp bò thành lát mỏng và ướp nhẹ.', 'Rửa kinh giới và để ráo.', 'Xào thịt bò lửa lớn vừa chín rồi thêm kinh giới đảo đều.']],
  ['Canh húng lủi thịt xay', 'lunch', 15, [['Thịt xay', 80, 'g'], ['Húng lủi', 50, 'g']], [
    'Rửa húng lủi và vò nhẹ cho dậy mùi.', 'Xào sơ thịt xay cho săn rồi thêm nước đun sôi.', 'Cho húng lủi vào nấu chín, nêm vừa ăn.']],
  ['Nước ép dưa hấu', 'breakfast', 8, [['Dưa hấu', 250, 'g'], ['Chanh', 1, 'quả']], [
    'Gọt vỏ dưa hấu và cắt thịt quả thành miếng nhỏ.', 'Vắt lấy nước cốt chanh.', 'Xay dưa hấu rồi lọc lấy nước, thêm nước chanh khuấy đều.']],
  ['Mứt dâu tây', 'breakfast', 20, [['Dâu tây', 200, 'g'], ['Đường', 80, 'g']], [
    'Rửa dâu tây, bỏ cuống và thái nhỏ.', 'Trộn dâu với đường rồi ướp khoảng 15 phút.', 'Đun lửa nhỏ và khuấy đều đến khi hỗn hợp sánh mịn.']],
  ['Bí ngòi xào tỏi', 'lunch', 10, [['Bí ngòi', 150, 'g'], ['Tỏi', 10, 'g']], [
    'Rửa bí ngòi và thái lát vừa ăn.', 'Băm nhỏ tỏi.', 'Phi thơm tỏi rồi xào bí ngòi lửa lớn đến khi chín tới.']],
  ['Khoai lang nướng', 'breakfast', 25, [['Khoai lang', 200, 'g']], [
    'Rửa sạch khoai lang và để ráo.', 'Xiên hoặc đặt khoai lên vỉ.', 'Nướng đến khi khoai chín mềm và thơm.']],
  ['Canh khoai môn thịt xay', 'lunch', 30, [['Khoai môn', 150, 'g'], ['Thịt xay', 80, 'g']], [
    'Gọt vỏ khoai môn, cắt miếng vừa ăn.', 'Xào sơ thịt xay rồi thêm nước đun sôi.', 'Cho khoai môn vào nấu đến khi mềm, nêm vừa ăn.']],
  ['Rau chân vịt xào tỏi', 'lunch', 10, [['Rau chân vịt', 150, 'g'], ['Tỏi', 10, 'g']], [
    'Nhặt và rửa sạch rau chân vịt.', 'Băm nhỏ tỏi.', 'Phi thơm tỏi rồi xào rau chân vịt lửa lớn đến khi chín tới.']],
  ['Xà lách trộn dầu mè', 'lunch', 10, [['Xà lách', 150, 'g'], ['Dầu mè', 10, 'ml'], ['Giấm', 10, 'ml'], ['Đường', 5, 'g']], [
    'Rửa sạch xà lách và để thật ráo.', 'Pha dầu mè, giấm và đường thành nước trộn.', 'Trộn đều xà lách với nước trộn ngay trước khi dùng.']],
  ['Hàu nướng mỡ hành', 'dinner', 15, [['Hàu', 200, 'g'], ['Hành lá', 0.5, 'bó'], ['Dầu ăn', 15, 'ml']], [
    'Rửa sạch hàu và tách vỏ một nửa.', 'Thái nhỏ hành lá rồi trộn với dầu ăn đã đun nóng.', 'Rưới mỡ hành lên hàu rồi nướng đến khi hàu chín.']],
  ['Cá thu sốt cà', 'dinner', 25, [['Cá thu', 200, 'g'], ['Cà chua', 100, 'g']], [
    'Làm sạch cá thu, cắt khúc và thấm khô.', 'Băm nhỏ cà chua rồi xào thành sốt.', 'Cho cá thu vào sốt cà, đun lửa nhỏ đến khi cá chín thấm vị.']],
  ['Cá cơm chiên giòn', 'dinner', 15, [['Cá cơm', 150, 'g'], ['Bột gạo', 30, 'g'], ['Nghệ', 5, 'g']], [
    'Rửa cá cơm và để ráo.', 'Trộn bột gạo, nghệ với cá cho phủ đều.', 'Chiên cá trong dầu nóng đến khi vàng giòn.']],
  ['Cá diêu hồng hấp gừng', 'dinner', 25, [['Cá diêu hồng', 250, 'g'], ['Gừng', 20, 'g']], [
    'Làm sạch cá diêu hồng và khứa nhẹ trên thân.', 'Thái sợi gừng và xếp lên cá.', 'Hấp cá đến khi thịt chín trắng, dễ tách xương.']],
  ['Đậu Hà Lan xào thịt', 'lunch', 15, [['Đậu Hà Lan', 150, 'g'], ['Thịt ba chỉ', 80, 'g']], [
    'Rửa đậu Hà Lan và để ráo.', 'Thái thịt ba chỉ thành lát mỏng.', 'Xào thịt ba chỉ cho săn rồi thêm đậu Hà Lan đảo đến khi chín.']],
  ['Tàu hũ ky xào nấm', 'lunch', 15, [['Tàu hũ ky', 100, 'g'], ['Nấm đùi gà', 150, 'g']], [
    'Ngâm tàu hũ ky cho mềm rồi cắt khúc.', 'Rửa nấm đùi gà và thái lát.', 'Xào nấm chín tới rồi thêm tàu hũ ky, nêm vừa ăn.']],
  ['Dưa leo trộn giấm', 'lunch', 10, [['Dưa leo', 200, 'g'], ['Giấm', 15, 'ml'], ['Tỏi', 10, 'g'], ['Đường', 5, 'g']], [
    'Rửa dưa leo và thái lát mỏng.', 'Pha giấm, đường và tỏi băm thành nước trộn.', 'Trộn đều dưa leo với nước trộn rồi để vài phút cho thấm.']],
];

const CRISPER = new Set([
  'Cà chua', 'Cà rốt', 'Bí đỏ', 'Bí xanh', 'Cà tím', 'Bắp cải', 'Rau cải', 'Cải thìa', 'Rau muống',
  'Hành lá', 'Hành tím', 'Hành tây', 'Tỏi', 'Gừng', 'Sả', 'Ớt', 'Nấm hương', 'Chanh', 'Dứa', 'Xoài',
  'Chuối', 'Dâu tây', 'Đậu bắp', 'Đậu que', 'Giá đỗ', 'Cần tây', 'Rau ngót', 'Rau dền', 'Rau mồng tơi',
  'Măng tây', 'Măng tươi', 'Su su', 'Mướp hương', 'Mướp đắng', 'Bông cải trắng', 'Nấm bào ngư', 'Cải xoong',
  'Hẹ', 'Tỏi tây', 'Riềng', 'Nghệ', 'Rau răm', 'Rau má', 'Tía tô', 'Kinh giới', 'Húng lủi', 'Cà pháo',
  'Củ sen', 'Khoai từ', 'Bắp non', 'Đậu đũa', 'Bí ngòi', 'Khoai lang', 'Khoai môn', 'Rau chân vịt', 'Xà lách',
  'Dưa leo', 'Táo', 'Nho', 'Lê', 'Kiwi', 'Việt quất', 'Mãng cầu', 'Sầu riêng', 'Nhãn', 'Dưa hấu', 'Khoai tây',
  'Đậu Hà Lan', 'Dừa', 'Hàu',
]);
const PANTRY = new Set(['Me', 'Gạo', 'Gạo nếp', 'Đậu xanh', 'Bún', 'Miến', 'Mì sợi', 'Nui', 'Yến mạch', 'Bánh mì', 'Nước mắm', 'Dầu ăn', 'Mật ong',
  'Bột gạo', 'Mì gói', 'Bánh tráng', 'Đường', 'Muối', 'Tiêu', 'Giấm', 'Sa tế', 'Sốt BBQ', 'Mù tạt', 'Bột cà ri', 'Ớt bột',
  'Quế', 'Hoa hồi', 'Đinh hương', 'Đậu đen', 'Đậu trắng', 'Đậu nành', 'Lạc', 'Hạt sen', 'Đậu lăng', 'Đậu gà', 'Hạt mè', 'Tàu hũ ky', 'Dầu mè']);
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
    const res = await callRetry('GET', path, { query: { ...query, limit: '100', ...(cursor ? { cursor } : {}) } });
    if (res.status >= 300) throw new Error(`GET ${path}: ${res.status} ${JSON.stringify(res.json)}`);
    const page = res.json.data ?? {};
    items.push(...(Array.isArray(page) ? page : page.items ?? []));
    cursor = page.nextCursor || res.json.meta?.nextCursor || undefined;
  } while (cursor);
  return items;
}

async function attachImage(purpose, target, file) {
  const bytes = await readFile(new URL(`./demo-food-images/${file}`, import.meta.url));
  const key = stableKey('demo-food-image-v1:', purpose, target, bytes);
  const grant = await mustRetry('POST', '/media/upload-urls', {
    key, body: { purpose, targetId: target, contentType: 'image/jpeg', size: bytes.length },
  });
  let download = await callRetry('GET', `/media/${grant.objectId}`);
  if (download.status !== 200) {
    const uploaded = await fetch(grant.uploadUrl, { method: 'PUT', headers: grant.headers, body: bytes });
    if (!uploaded.ok) throw new Error(`PUT ảnh ${file} HTTP ${uploaded.status}`);
    await mustRetry('POST', `/media/${grant.objectId}/complete`, { key: stableKey('complete:', grant.objectId) });
    download = await callRetry('GET', `/media/${grant.objectId}`);
  }
  if (download.status !== 200) throw new Error(`Không mở được ảnh ${file} (HTTP ${download.status}: ${JSON.stringify(download.json)})`);
  let downloaded;
  for (let attempt = 0; ; attempt++) {
    try {
      downloaded = await fetch(download.json.data.downloadUrl);
      if (downloaded.ok || attempt >= 3) break;
    } catch (err) {
      if (attempt >= 3) throw err;
    }
    await sleep(1000 * 2 ** attempt);
  }
  const data = new Uint8Array(await downloaded.arrayBuffer());
  if (!downloaded.ok || data[0] !== 0xff || data[1] !== 0xd8) throw new Error(`Ảnh ${file} chưa đọc được từ kho media`);
  return grant.objectId;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Gọi API, chờ tăng dần rồi thử lại khi bị giới hạn tần suất hoặc lỗi máy chủ tạm thời. */
async function callRetry(method, p, opts) {
  for (let attempt = 0; ; attempt++) {
    const r = await call(method, p, opts);
    if ((r.status !== 429 && r.status < 500) || attempt >= 12) return r;
    await sleep(Math.min(15000, 1500 * 2 ** attempt));
  }
}

async function mustRetry(method, p, opts) {
  const r = await callRetry(method, p, opts);
  if (r.status < 300) return r.json.data;
  throw new Error(`${method} ${p}: ${r.status} ${JSON.stringify(r.json)}`);
}

function recipeInput(recipe, name, imageObjectId) {
  const { servings, mealSlot, cookMinutes, steps, notes, ingredients } = recipe;
  return { name, servings, mealSlot, cookMinutes, steps, notes, ingredients, ...(imageObjectId ? { imageObjectId } : {}) };
}

await login(process.env.DEMO_ADMIN_EMAIL ?? 'admin@example.com', process.env.DEMO_ADMIN_PASSWORD);
const catalog = await mustRetry('GET', '/catalog');
const units = new Map(catalog.units.map(({ name, id }) => [name, id]));
const foods = new Map((await list('/admin/foods')).filter(food => food.scope === 'global' && food.status === 'active').map(food => [food.name, food]));
const recipeNames = new Set(recipes.map(([name]) => name));
const foodHints = new Map();
for (const [, , , lines] of recipes) for (const [name, , unit] of lines) if (!foodHints.has(name)) foodHints.set(name, unit);
for (const name of photos.keys()) if (!recipeNames.has(name) && !foodHints.has(name)) foodHints.set(name, 'g');
for (const unit of new Set(foodHints.values())) {
  if (units.has(unit)) continue;
  const created = await mustRetry('POST', '/admin/units', {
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
  const created = await mustRetry('POST', '/admin/foods', {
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
  if (process.env.DEMO_SKIP_FOODS === '1') break;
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
    recipe = await mustRetry('POST', templatePath, {
      key: stableKey('demo-template-v1:', name),
      body: { name, servings: 1, mealSlot, cookMinutes, steps, ingredients, status: 'published' },
    });
    console.log(`Công thức mẫu ${name}`);
  }
  if (recipe.status === 'published' && shouldAttach(recipe.imageObjectId) && photos.has(name)) {
    const image = await attachImage('recipe', recipe.id, photos.get(name));
    await mustRetry('PUT', `${templatePath}/${recipe.id}`, {
      ifMatch: recipe.version, body: { ...recipeInput(recipe, name, image), status: recipe.status },
    });
  }
}

await login();
for (const space of await list('/spaces')) {
  const pantry = await mustRetry('GET', `/spaces/${space.id}/lots/summary`);
  for (const food of pantry.groups) {
    if (!shouldAttach(food.imageObjectId) || !photos.has(food.name) || foods.get(food.name)?.id === food.foodId) continue;
    await attachImage('food', food.foodId, photos.get(food.name));
  }
  const path = `/spaces/${space.id}/recipes`;
  for (const recipe of await list(path, { source: 'space' })) {
    const name = recipe.name.replace(/ · Demo clip$/, '');
    if (!photos.has(name) || (!shouldAttach(recipe.imageObjectId) && name === recipe.name)) continue;
    const image = shouldAttach(recipe.imageObjectId) ? await attachImage('recipe', recipe.id, photos.get(name)) : recipe.imageObjectId;
    const updated = await mustRetry('PUT', `${path}/${recipe.id}`, {
      ifMatch: recipe.version, body: recipeInput(recipe, name, image),
    });
    if (updated.name !== name || updated.imageObjectId !== image) throw new Error(`Chưa cập nhật món ${name}`);
    console.log(`Ảnh món ${name} · ${updated.id}`);
  }
}
