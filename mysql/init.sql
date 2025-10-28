DROP TABLE IF EXISTS transactions;

CREATE TABLE IF NOT EXISTS transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type ENUM('income','expense') NOT NULL,
  category VARCHAR(100) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  date DATE NOT NULL,
  note VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_date (date),
  INDEX idx_type (type),
  INDEX idx_category (category)
);

INSERT INTO transactions (type, category, amount, date, note) VALUES
('income','เงินเดือน',25000.00, DATE_SUB(CURDATE(), INTERVAL 40 DAY), 'รับเงินเดือน'),
('expense','อาหาร',120.00, DATE_SUB(CURDATE(), INTERVAL 39 DAY), 'ข้าวเที่ยง'),
('expense','เดินทาง',45.50, DATE_SUB(CURDATE(), INTERVAL 39 DAY), 'รถเมล์'),
('income','ฟรีแลนซ์',3500.00, DATE_SUB(CURDATE(), INTERVAL 35 DAY), 'โปรเจกต์ย่อย'),
('expense','ของใช้',299.00, DATE_SUB(CURDATE(), INTERVAL 34 DAY), 'สบู่/แชมพู'),
('expense','บันเทิง',129.00, DATE_SUB(CURDATE(), INTERVAL 30 DAY), 'สตรีมมิ่ง'),
('income','ดอกเบี้ย',120.00, DATE_SUB(CURDATE(), INTERVAL 28 DAY), 'ดอกเบี้ยเงินฝาก'),
('expense','อาหาร',85.00, DATE_SUB(CURDATE(), INTERVAL 28 DAY), 'ก๋วยเตี๋ยว'),
('expense','เดินทาง',52.00, DATE_SUB(CURDATE(), INTERVAL 27 DAY), 'BTS'),
('income','เงินเดือน',25000.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'รับเงินเดือน'),
('expense','อาหาร',150.00, DATE_SUB(CURDATE(), INTERVAL 9 DAY), 'ข้าวเย็น'),
('expense','ของใช้',199.00, DATE_SUB(CURDATE(), INTERVAL 9 DAY), 'ทิชชู/ผงซักฟอก'),
('expense','สุขภาพ',550.00, DATE_SUB(CURDATE(), INTERVAL 8 DAY), 'วิตามิน'),
('income','ฟรีแลนซ์',4200.00, DATE_SUB(CURDATE(), INTERVAL 7 DAY), 'เว็บเพจ 1 หน้า'),
('expense','เดินทาง',48.50, DATE_SUB(CURDATE(), INTERVAL 7 DAY), 'มอเตอร์ไซค์'),
('expense','อาหาร',95.00, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'ข้าวมันไก่'),
('expense','บันเทิง',59.00, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'ค่าเพลง'),
('income','อื่น ๆ',500.00, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'ขายของมือสอง'),
('expense','อาหาร',75.00, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'ข้าวแกง'),
('expense','เดินทาง',50.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'รถไฟฟ้า'),
('expense','ของใช้',89.00, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'สบู่');
