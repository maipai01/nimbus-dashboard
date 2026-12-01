export const METRICS: Record<string, { label: string; unit: string; digits: number }> = {
	temperature: { label: 'อุณหภูมิ', unit: '°C', digits: 1 },
	humidity: { label: 'ความชื้น', unit: '%', digits: 0 },
	pressure: { label: 'ความกดอากาศ', unit: 'hPa', digits: 1 },
	lux: { label: 'แสง', unit: 'lx', digits: 0 },
	dht22_temperature: { label: 'อุณหภูมิ (DHT22)', unit: '°C', digits: 1 },
	dht22_humidity: { label: 'ความชื้น (DHT22)', unit: '%', digits: 0 },
	rain: { label: 'ฝน (MH-RD)', unit: '', digits: 0 },
	cover_angle_deg: { label: 'มุมหลังคา', unit: '°', digits: 1 },
	wind_tilt_deg: { label: 'ใบรับลมเอียง', unit: '°', digits: 1 },
	gust_index: { label: 'ดัชนีลมกระโชก', unit: '×', digits: 2 },
	cover_closed: { label: 'Reed (ราวหุบสุด)', unit: '', digits: 0 }
};

export const COMPONENTS: Record<string, string> = {
	rain_sensor: 'เซนเซอร์ฝนเปียก',
	dark_cloud: 'เมฆฝนจากภาพ',
	classifier: 'โอกาสฝนจากภาพ',
	lux_drop: 'แสงลดฮวบ',
	humidity: 'ความชื้นพุ่ง',
	pressure: 'ความกดอากาศเปลี่ยน',
	gust: 'ลมกระโชก'
};

export const EVENTS: Record<string, string> = {
	close: 'สั่งหุบราว',
	open: 'สั่งกางราว',
	warn: 'เตือนล่วงหน้า',
	notify: 'แจ้งเตือน (โหมด Manual)',
	cover_blocked: 'ราวติดขัด → กางกลับ',
	cover_jammed: 'หุบไม่สุด',
	offline_close: 'หุบเองตอนเน็ตหลุด',
	laundry_start: 'เริ่มตากผ้า',
	laundry_stop: 'เลิกนับเวลาตากผ้า',
	laundry_dry: 'ผ้าแห้งแล้ว',
	online: 'Gateway ออนไลน์',
	offline: 'Gateway ออฟไลน์',
	mode: 'เปลี่ยนโหมด',
	ack: 'ผลการสั่งงาน'
};

export const WEATHER: Record<string, string> = {
	clear: 'ฟ้าใส',
	cloudy: 'มีเมฆ',
	rain_cloud: 'เมฆฝน',
	night: 'กลางคืน/มืด'
};

export function fmt(v: number | null | undefined, digits = 1): string {
	if (v === null || v === undefined || Number.isNaN(v)) return '–';
	return v.toLocaleString('th-TH', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function ago(ts?: number | null): string {
	if (!ts) return '–';
	const s = Math.max(0, Date.now() / 1000 - ts);
	if (s < 60) return `${Math.round(s)} วินาทีที่แล้ว`;
	if (s < 3600) return `${Math.round(s / 60)} นาทีที่แล้ว`;
	if (s < 86400) return `${Math.round(s / 3600)} ชม.ที่แล้ว`;
	return new Date(ts * 1000).toLocaleString('th-TH');
}

export function clock(ts: number): string {
	return new Date(ts * 1000).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function riskTone(risk: number, t: { warn: number; close: number }): 'ok' | 'warn' | 'bad' {
	return risk >= t.close ? 'bad' : risk >= t.warn ? 'warn' : 'ok';
}
