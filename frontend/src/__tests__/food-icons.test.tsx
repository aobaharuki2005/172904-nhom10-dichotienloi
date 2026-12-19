import { render, screen } from '@testing-library/react-native';

import { FoodRow } from '@/features/fridge/FoodRow';
import { ART_INK } from '@/features/food-icons/artCanvas';
import { FOOD_ART_DEFS, buildFoodArt, findFoodArtDef, foodArtFor, normalizeFoodName } from '@/features/food-icons/foodArt';
import { FoodIcon } from '@/features/food-icons/FoodIcon';

describe('Thư viện ảnh pixel-art nguyên liệu', () => {
  it('có đúng 205 nguyên liệu, mã và tên không trùng', () => {
    expect(FOOD_ART_DEFS).toHaveLength(205);
    expect(new Set(FOOD_ART_DEFS.map((d) => d.id)).size).toBe(205);
    expect(new Set(FOOD_ART_DEFS.map((d) => d.name)).size).toBe(205);
  });

  it('mỗi nguyên liệu vẽ ra ảnh có viền, nhiều lớp màu và không rỗng', () => {
    for (const def of FOOD_ART_DEFS) {
      const art = buildFoodArt(def);
      expect(art.runs.length).toBeGreaterThan(20);
      expect(art.layers.some((layer) => layer.color === ART_INK)).toBe(true);
      expect(art.layers.length).toBeGreaterThan(2);
      for (const layer of art.layers) {
        expect(layer.d.length).toBeGreaterThan(0);
        expect(layer.d.startsWith('M')).toBe(true);
      }
    }
  });

  it('nhận diện theo tên có dấu, không dấu và tên ghép', () => {
    expect(findFoodArtDef('Cà chua')?.id).toBe('tomato');
    expect(findFoodArtDef('ca chua')?.id).toBe('tomato');
    expect(findFoodArtDef('Cà chua bi')?.id).toBe('tomato');
    expect(findFoodArtDef('Thịt ba chỉ')?.id).toBe('pork_belly');
    expect(findFoodArtDef('Hành lá')?.id).toBe('scallion');
    expect(findFoodArtDef('Sữa tươi')?.id).toBe('milk');
    expect(findFoodArtDef('Nước mắm')?.id).toBe('fish_sauce');
    expect(findFoodArtDef('Bánh mì')?.id).toBe('bread');
    expect(findFoodArtDef('Gạo')?.id).toBe('rice');
    expect(findFoodArtDef('Me')?.id).toBe('tamarind');
    expect(findFoodArtDef('Giá đỗ')?.id).toBe('bean_sprouts');
    expect(findFoodArtDef('Đậu phụ')?.id).toBe('firm_tofu');
    expect(findFoodArtDef('Cá lóc')?.id).toBe('snakehead');
    expect(findFoodArtDef('Cá basa')?.id).toBe('basa');
    expect(normalizeFoodName('Đậu phụ')).toBe('dau phu');
    expect(findFoodArtDef('Cần tây')?.id).toBe('celery');
    expect(findFoodArtDef('can tay')?.id).toBe('celery');
    expect(findFoodArtDef('Dâu tây')?.id).toBe('strawberry');
    expect(findFoodArtDef('Việt quất')?.id).toBe('blueberry');
    expect(findFoodArtDef('Măng cụt')?.id).toBe('mangosteen');
    expect(findFoodArtDef('Chả giò')?.id).toBe('cha_gio');
    expect(findFoodArtDef('Bạch tuộc')?.id).toBe('octopus');
    expect(findFoodArtDef('Hạt điều')?.id).toBe('cashew');
    expect(findFoodArtDef('Yến mạch')?.id).toBe('oats');
    expect(findFoodArtDef('Tương đen')?.id).toBe('black_bean_paste');
    expect(findFoodArtDef('Hoa hồi')?.id).toBe('star_anise');
    expect(findFoodArtDef('Mù tạt')?.id).toBe('mustard');
    expect(findFoodArtDef('hành tây')?.id).toBe('onion');
    expect(findFoodArtDef('Bánh mì trứng')?.id).toBe('bread');
  });

  it('phân biệt Dứa (thơm) và Dừa (coconut) nhờ dấu', () => {
    expect(findFoodArtDef('Dứa')?.id).toBe('pineapple');
    expect(findFoodArtDef('Dừa')?.id).toBe('coconut');
    expect(findFoodArtDef('Thơm')?.id).toBe('pineapple');
  });

  it('tên lạ dùng ảnh giỏ rau quả dự phòng, không có chữ cái', () => {
    expect(findFoodArtDef('Nguyên liệu lạ')).toBeUndefined();
    expect(foodArtFor('Nguyên liệu lạ').def.id).toBe('misc');
    expect(buildFoodArt(foodArtFor('Nguyên liệu lạ').def).runs.length).toBeGreaterThan(10);
  });
});

describe('FoodIcon thay chữ cái đầu', () => {
  it('FoodIcon vẽ ảnh SVG và không hiển thị ký tự chữ', async () => {
    const { toJSON } = await render(<FoodIcon name="Cà chua" size={48} testID="icon" />);
    expect(screen.getByTestId('icon')).toBeTruthy();
    const tree = JSON.stringify(toJSON());
    expect(tree).toContain('Path');
    expect(screen.queryByText('C')).toBeNull();
  });

  it('FoodRow hiển thị ảnh nguyên liệu thay cho chữ cái đầu', async () => {
    await render(<FoodRow name="Cà chua" subtitle="Sắp hết hạn" quantity="1 kg" state="expiring" />);
    expect(screen.getByTestId('food-icon-Cà chua')).toBeTruthy();
    expect(screen.getByText('Cà chua')).toBeTruthy();
    expect(screen.queryByText('C')).toBeNull();
  });

  it('FoodRow vẫn có chip trạng thái bằng chữ và nhãn trợ năng khi bấm được', async () => {
    await render(<FoodRow name="Đậu phụ" subtitle="Hết hạn 07/12" quantity="2 bìa" state="expired" onPress={() => {}} />);
    expect(screen.getByTestId('food-icon-Đậu phụ')).toBeTruthy();
    expect(screen.getByText('Hết hạn 07/12')).toBeTruthy();
    expect(screen.getByText('Đã hết hạn')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Đậu phụ' })).toBeTruthy();
    expect(screen.queryByText('Đ')).toBeNull();
  });
});
