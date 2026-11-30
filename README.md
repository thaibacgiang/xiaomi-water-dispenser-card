# Xiaomi Water Dispenser Card

Card Lovelace cho cây nước nóng lạnh Xiaomi Smart Water Dispenser (Hot and Cold) trong Home Assistant (tích hợp Xiaomi Miot Auto).

## Cài đặt

### HACS (khuyến nghị)
1. HACS → ⋮ → **Custom repositories**
2. Dán URL repo này, chọn loại **Dashboard** (Lovelace) → Add
3. Tìm "Xiaomi Water Dispenser Card" → Download → tải lại trình duyệt

### Thủ công
1. Chép `xiaomi-water-dispenser-card.js` vào `/config/www/`
2. Cài đặt → Dashboard → ⋮ → Tài nguyên → thêm `/local/xiaomi-water-dispenser-card.js` (JavaScript Module)

## Sử dụng

```yaml
type: custom:xiaomi-water-dispenser-card
name: Cây nước nóng lạnh
prefix: xiaomi_sg_972748285_v2
```

Ghi đè entity (tùy chọn):

```yaml
type: custom:xiaomi-water-dispenser-card
prefix: xiaomi_sg_972748285_v2
entities:
  target: number.xxx
  mode: select.xxx
  status: sensor.xxx
extra:
  - sensor.ten_entity_khac
```

Các khóa `entities`: target, mode, status, fault, outTemp, coolTemp, roomTemp, hasWater, pure, rinse, rinseProg, childLock, icing, button, buzzer, remind.
