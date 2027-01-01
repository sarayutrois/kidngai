export type GeoCoord = {
  lat: number;
  lon: number;
};

export type ProvinceCoordinate = GeoCoord & {
  labelTh: string;
};

export const THAI_PROVINCE_COORDS: Record<string, ProvinceCoordinate> = {
  กรุงเทพมหานคร: { lat: 13.7563, lon: 100.5018, labelTh: "กรุงเทพมหานคร" },
  กระบี่: { lat: 8.0863, lon: 98.9063, labelTh: "กระบี่" },
  กาญจนบุรี: { lat: 14.0228, lon: 99.5328, labelTh: "กาญจนบุรี" },
  กาฬสินธุ์: { lat: 16.4314, lon: 103.5059, labelTh: "กาฬสินธุ์" },
  กำแพงเพชร: { lat: 16.4828, lon: 99.5227, labelTh: "กำแพงเพชร" },
  ขอนแก่น: { lat: 16.4322, lon: 102.8236, labelTh: "ขอนแก่น" },
  จันทบุรี: { lat: 12.6113, lon: 102.1039, labelTh: "จันทบุรี" },
  ฉะเชิงเทรา: { lat: 13.6904, lon: 101.0779, labelTh: "ฉะเชิงเทรา" },
  ชลบุรี: { lat: 13.3611, lon: 100.9847, labelTh: "ชลบุรี" },
  ชัยนาท: { lat: 15.1852, lon: 100.1251, labelTh: "ชัยนาท" },
  ชัยภูมิ: { lat: 15.8068, lon: 102.0315, labelTh: "ชัยภูมิ" },
  ชุมพร: { lat: 10.493, lon: 99.18, labelTh: "ชุมพร" },
  เชียงราย: { lat: 19.9105, lon: 99.8406, labelTh: "เชียงราย" },
  เชียงใหม่: { lat: 18.7883, lon: 98.9853, labelTh: "เชียงใหม่" },
  ตรัง: { lat: 7.5594, lon: 99.6114, labelTh: "ตรัง" },
  ตราด: { lat: 12.2428, lon: 102.5175, labelTh: "ตราด" },
  ตาก: { lat: 16.884, lon: 99.1258, labelTh: "ตาก" },
  นครนายก: { lat: 14.2069, lon: 101.2131, labelTh: "นครนายก" },
  นครปฐม: { lat: 13.8196, lon: 100.0622, labelTh: "นครปฐม" },
  นครพนม: { lat: 17.392, lon: 104.7696, labelTh: "นครพนม" },
  นครราชสีมา: { lat: 14.9799, lon: 102.0978, labelTh: "นครราชสีมา" },
  นครศรีธรรมราช: { lat: 8.4304, lon: 99.9631, labelTh: "นครศรีธรรมราช" },
  นครสวรรค์: { lat: 15.693, lon: 100.1226, labelTh: "นครสวรรค์" },
  นนทบุรี: { lat: 13.8621, lon: 100.5144, labelTh: "นนทบุรี" },
  นราธิวาส: { lat: 6.4255, lon: 101.8253, labelTh: "นราธิวาส" },
  น่าน: { lat: 18.7756, lon: 100.773, labelTh: "น่าน" },
  บึงกาฬ: { lat: 18.3609, lon: 103.6464, labelTh: "บึงกาฬ" },
  บุรีรัมย์: { lat: 14.993, lon: 103.1029, labelTh: "บุรีรัมย์" },
  ปทุมธานี: { lat: 14.0208, lon: 100.525, labelTh: "ปทุมธานี" },
  ประจวบคีรีขันธ์: { lat: 11.8124, lon: 99.7973, labelTh: "ประจวบคีรีขันธ์" },
  ปราจีนบุรี: { lat: 14.0509, lon: 101.3727, labelTh: "ปราจีนบุรี" },
  ปัตตานี: { lat: 6.8695, lon: 101.2505, labelTh: "ปัตตานี" },
  พระนครศรีอยุธยา: { lat: 14.3532, lon: 100.5689, labelTh: "พระนครศรีอยุธยา" },
  พะเยา: { lat: 19.1665, lon: 99.9019, labelTh: "พะเยา" },
  พังงา: { lat: 8.4501, lon: 98.5255, labelTh: "พังงา" },
  พัทลุง: { lat: 7.6167, lon: 100.074, labelTh: "พัทลุง" },
  พิจิตร: { lat: 16.4429, lon: 100.3482, labelTh: "พิจิตร" },
  พิษณุโลก: { lat: 16.8211, lon: 100.2659, labelTh: "พิษณุโลก" },
  เพชรบุรี: { lat: 13.1119, lon: 99.9391, labelTh: "เพชรบุรี" },
  เพชรบูรณ์: { lat: 16.419, lon: 101.1591, labelTh: "เพชรบูรณ์" },
  แพร่: { lat: 18.1446, lon: 100.1403, labelTh: "แพร่" },
  ภูเก็ต: { lat: 7.8804, lon: 98.3923, labelTh: "ภูเก็ต" },
  มหาสารคาม: { lat: 16.1851, lon: 103.3026, labelTh: "มหาสารคาม" },
  มุกดาหาร: { lat: 16.5425, lon: 104.7209, labelTh: "มุกดาหาร" },
  แม่ฮ่องสอน: { lat: 19.302, lon: 97.9654, labelTh: "แม่ฮ่องสอน" },
  ยโสธร: { lat: 15.7926, lon: 104.1453, labelTh: "ยโสธร" },
  ยะลา: { lat: 6.5411, lon: 101.2804, labelTh: "ยะลา" },
  ร้อยเอ็ด: { lat: 16.0538, lon: 103.652, labelTh: "ร้อยเอ็ด" },
  ระนอง: { lat: 9.9529, lon: 98.6085, labelTh: "ระนอง" },
  ระยอง: { lat: 12.6814, lon: 101.2816, labelTh: "ระยอง" },
  ราชบุรี: { lat: 13.5283, lon: 99.8134, labelTh: "ราชบุรี" },
  ลพบุรี: { lat: 14.7995, lon: 100.6534, labelTh: "ลพบุรี" },
  ลำปาง: { lat: 18.2888, lon: 99.4909, labelTh: "ลำปาง" },
  ลำพูน: { lat: 18.5745, lon: 99.0087, labelTh: "ลำพูน" },
  เลย: { lat: 17.486, lon: 101.7223, labelTh: "เลย" },
  ศรีสะเกษ: { lat: 15.1186, lon: 104.322, labelTh: "ศรีสะเกษ" },
  สกลนคร: { lat: 17.1546, lon: 104.1348, labelTh: "สกลนคร" },
  สงขลา: { lat: 7.1898, lon: 100.5954, labelTh: "สงขลา" },
  สตูล: { lat: 6.6238, lon: 100.0674, labelTh: "สตูล" },
  สมุทรปราการ: { lat: 13.5991, lon: 100.5998, labelTh: "สมุทรปราการ" },
  สมุทรสงคราม: { lat: 13.4098, lon: 100.0023, labelTh: "สมุทรสงคราม" },
  สมุทรสาคร: { lat: 13.5475, lon: 100.2744, labelTh: "สมุทรสาคร" },
  สระแก้ว: { lat: 13.824, lon: 102.0646, labelTh: "สระแก้ว" },
  สระบุรี: { lat: 14.5289, lon: 100.9101, labelTh: "สระบุรี" },
  สิงห์บุรี: { lat: 14.8936, lon: 100.3967, labelTh: "สิงห์บุรี" },
  สุพรรณบุรี: { lat: 14.4745, lon: 100.1177, labelTh: "สุพรรณบุรี" },
  สุราษฎร์ธานี: { lat: 9.1382, lon: 99.3215, labelTh: "สุราษฎร์ธานี" },
  สุรินทร์: { lat: 14.8829, lon: 103.4937, labelTh: "สุรินทร์" },
  สุโขทัย: { lat: 17.0056, lon: 99.8264, labelTh: "สุโขทัย" },
  หนองคาย: { lat: 17.8783, lon: 102.742, labelTh: "หนองคาย" },
  หนองบัวลำภู: { lat: 17.2218, lon: 102.426, labelTh: "หนองบัวลำภู" },
  อ่างทอง: { lat: 14.5896, lon: 100.4551, labelTh: "อ่างทอง" },
  อำนาจเจริญ: { lat: 15.8657, lon: 104.6258, labelTh: "อำนาจเจริญ" },
  อุดรธานี: { lat: 17.4138, lon: 102.7872, labelTh: "อุดรธานี" },
  อุตรดิตถ์: { lat: 17.6201, lon: 100.0993, labelTh: "อุตรดิตถ์" },
  อุทัยธานี: { lat: 15.3835, lon: 100.0246, labelTh: "อุทัยธานี" },
  อุบลราชธานี: { lat: 15.2448, lon: 104.8473, labelTh: "อุบลราชธานี" },
};

const ENGLISH_PROVINCE_ALIASES: Record<string, string> = {
  bangkok: "กรุงเทพมหานคร",
  chiangmai: "เชียงใหม่",
  "chiang mai": "เชียงใหม่",
  chiangrai: "เชียงราย",
  "chiang rai": "เชียงราย",
  chonburi: "ชลบุรี",
  phuket: "ภูเก็ต",
  khonkaen: "ขอนแก่น",
  "khon kaen": "ขอนแก่น",
  korat: "นครราชสีมา",
  "nakhon ratchasima": "นครราชสีมา",
  nonthaburi: "นนทบุรี",
  "pathum thani": "ปทุมธานี",
  "samut prakan": "สมุทรปราการ",
  songkhla: "สงขลา",
  "surat thani": "สุราษฎร์ธานี",
  ayutthaya: "พระนครศรีอยุธยา",
  rayong: "ระยอง",
  "udon thani": "อุดรธานี",
  "ubon ratchathani": "อุบลราชธานี",
};

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const DEFAULT_COORDS: ProvinceCoordinate = THAI_PROVINCE_COORDS["กรุงเทพมหานคร"]!;

export function getThaiProvinceCoordinates(province?: string): ProvinceCoordinate {
  if (!province) return DEFAULT_COORDS;
  const trimmed = province.trim();
  const direct = THAI_PROVINCE_COORDS[trimmed];
  if (direct) return direct;
  const alias = ENGLISH_PROVINCE_ALIASES[trimmed.toLowerCase()];
  if (alias && THAI_PROVINCE_COORDS[alias]) return THAI_PROVINCE_COORDS[alias]!;
  return DEFAULT_COORDS;
}

export function dateToDayOfYear(date: string): number {
  const [yearStr = "2026", monthStr = "01", dayStr = "01"] = date.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return 172;
  }
  const start = Date.UTC(year, 0, 0);
  const current = Date.UTC(year, month - 1, day);
  return Math.max(1, Math.min(366, Math.floor((current - start) / 86_400_000)));
}

export type SolarPosition = {
  altitudeDeg: number;
  azimuthDeg: number;
  zenithDeg: number;
  declinationDeg: number;
};

/**
 * NOAA simplified solar position equations.
 * Azimuth is measured clockwise from North (0° = N, 90° = E, 180° = S, 270° = W).
 */
export function computeSolarPosition(input: {
  latitude: number;
  longitude: number;
  dayOfYear: number;
  localHours: number;
  timezoneOffsetHours?: number;
}): SolarPosition {
  const tz = input.timezoneOffsetHours ?? 7;
  const gamma = ((2 * Math.PI) / 365) * (input.dayOfYear - 1 + (input.localHours - 12) / 24);

  const eqTimeMin =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const declRad =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const timeOffsetMin = eqTimeMin + 4 * input.longitude - 60 * tz;
  const trueSolarTimeMin = input.localHours * 60 + timeOffsetMin;
  const hourAngleDeg = trueSolarTimeMin / 4 - 180;
  const hourAngleRad = hourAngleDeg * DEG2RAD;
  const latRad = input.latitude * DEG2RAD;

  const cosZenith = Math.max(
    -1,
    Math.min(
      1,
      Math.sin(latRad) * Math.sin(declRad) +
        Math.cos(latRad) * Math.cos(declRad) * Math.cos(hourAngleRad),
    ),
  );
  const zenithRad = Math.acos(cosZenith);
  const zenithDeg = zenithRad * RAD2DEG;
  const altitudeDeg = 90 - zenithDeg;

  let azimuthDeg = 180;
  const sinZenith = Math.sin(zenithRad);
  const cosLat = Math.cos(latRad);
  if (Math.abs(sinZenith) > 1e-6 && Math.abs(cosLat) > 1e-6) {
    const cosAz = Math.max(
      -1,
      Math.min(
        1,
        (Math.sin(declRad) - Math.sin(latRad) * cosZenith) /
          (cosLat * sinZenith),
      ),
    );
    const rawAz = Math.acos(cosAz) * RAD2DEG;
    azimuthDeg = hourAngleDeg > 0 ? (360 - rawAz) % 360 : rawAz;
  }

  return {
    altitudeDeg,
    azimuthDeg,
    zenithDeg,
    declinationDeg: declRad * RAD2DEG,
  };
}

export type SunPathPoint = {
  localHour: number;
  altitudeDeg: number;
  azimuthDeg: number;
};

export type SunPathSummary = {
  dayOfYear: number;
  sunriseLocalHour: number;
  sunsetLocalHour: number;
  solarNoonLocalHour: number;
  maxAltitudeDeg: number;
  sunriseAzimuthDeg: number;
  sunsetAzimuthDeg: number;
  points: SunPathPoint[];
};

export function computeSunPathForDate(input: {
  latitude: number;
  longitude: number;
  dayOfYear: number;
  timezoneOffsetHours?: number;
  stepMinutes?: number;
}): SunPathSummary {
  const tz = input.timezoneOffsetHours ?? 7;
  const stepMin = input.stepMinutes ?? 20;
  const fineStepHours = 1 / 60;

  let sunriseLocalHour = 6;
  let sunsetLocalHour = 18;
  let solarNoonLocalHour = 12;
  let maxAltitudeDeg = -90;
  let foundSunrise = false;

  for (let h = 0; h <= 24; h += fineStepHours) {
    const pos = computeSolarPosition({
      latitude: input.latitude,
      longitude: input.longitude,
      dayOfYear: input.dayOfYear,
      localHours: h,
      timezoneOffsetHours: tz,
    });
    if (!foundSunrise && pos.altitudeDeg >= 0) {
      sunriseLocalHour = h;
      foundSunrise = true;
    }
    if (foundSunrise && pos.altitudeDeg >= 0) {
      sunsetLocalHour = h;
    }
    if (pos.altitudeDeg > maxAltitudeDeg) {
      maxAltitudeDeg = pos.altitudeDeg;
      solarNoonLocalHour = h;
    }
  }

  const sunriseAzimuthDeg = computeSolarPosition({
    latitude: input.latitude,
    longitude: input.longitude,
    dayOfYear: input.dayOfYear,
    localHours: sunriseLocalHour,
    timezoneOffsetHours: tz,
  }).azimuthDeg;

  const sunsetAzimuthDeg = computeSolarPosition({
    latitude: input.latitude,
    longitude: input.longitude,
    dayOfYear: input.dayOfYear,
    localHours: sunsetLocalHour,
    timezoneOffsetHours: tz,
  }).azimuthDeg;

  const points: SunPathPoint[] = [];
  const startMin = Math.floor(sunriseLocalHour * 60);
  const endMin = Math.ceil(sunsetLocalHour * 60);
  for (let m = startMin; m <= endMin; m += stepMin) {
    const h = m / 60;
    const pos = computeSolarPosition({
      latitude: input.latitude,
      longitude: input.longitude,
      dayOfYear: input.dayOfYear,
      localHours: h,
      timezoneOffsetHours: tz,
    });
    points.push({
      localHour: h,
      altitudeDeg: Math.max(0, pos.altitudeDeg),
      azimuthDeg: pos.azimuthDeg,
    });
  }
  if (points.length === 0 || points[points.length - 1]!.localHour < sunsetLocalHour) {
    points.push({
      localHour: sunsetLocalHour,
      altitudeDeg: 0,
      azimuthDeg: sunsetAzimuthDeg,
    });
  }

  return {
    dayOfYear: input.dayOfYear,
    sunriseLocalHour,
    sunsetLocalHour,
    solarNoonLocalHour,
    maxAltitudeDeg,
    sunriseAzimuthDeg,
    sunsetAzimuthDeg,
    points,
  };
}

/**
 * Relative clear-sky Plane-of-Array (POA) irradiance weight at a given instant.
 * Combines direct beam incidence on the tilted panel + isotropic sky diffuse radiation.
 */
export function computePlaneOfArrayWeight(input: {
  latitude: number;
  longitude: number;
  dayOfYear: number;
  localHours: number;
  roofAzimuthDeg: number;
  roofTiltDeg: number;
  timezoneOffsetHours?: number;
}): number {
  const pos = computeSolarPosition({
    latitude: input.latitude,
    longitude: input.longitude,
    dayOfYear: input.dayOfYear,
    localHours: input.localHours,
    timezoneOffsetHours: input.timezoneOffsetHours ?? 7,
  });
  if (pos.altitudeDeg <= 0) return 0;

  const altRad = pos.altitudeDeg * DEG2RAD;
  const zenRad = pos.zenithDeg * DEG2RAD;
  const tiltRad = Math.max(0, Math.min(90, input.roofTiltDeg)) * DEG2RAD;
  const azDiffRad = (pos.azimuthDeg - input.roofAzimuthDeg) * DEG2RAD;

  // Approximate clear-sky atmospheric transmission (Kasten-Young style air mass factor)
  const sinAlt = Math.max(0.01, Math.sin(altRad));
  const airMass = 1 / (sinAlt + 0.50572 * Math.pow(pos.altitudeDeg + 6.07995, -1.6364));
  const directNormalFactor = Math.pow(0.7, Math.pow(Math.min(airMass, 20), 0.678));

  const cosIncidence = Math.max(
    0,
    Math.cos(zenRad) * Math.cos(tiltRad) +
      Math.sin(zenRad) * Math.sin(tiltRad) * Math.cos(azDiffRad),
  );

  const directBeam = directNormalFactor * cosIncidence;
  // Tropical sky diffuse component (~22% of clear-sky GHI) weighted by sky view factor
  const diffuseSky = 0.22 * sinAlt * ((1 + Math.cos(tiltRad)) / 2);

  return Math.max(0, directBeam + diffuseSky);
}

export function formatLocalHourTh(localHour: number): string {
  const totalMin = Math.round(localHour * 60);
  const clamped = ((totalMin % 1440) + 1440) % 1440;
  const hh = Math.floor(clamped / 60);
  const mm = clamped % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function directionLabelTh(azimuthDeg: number): string {
  const a = ((azimuthDeg % 360) + 360) % 360;
  if (a >= 337.5 || a < 22.5) return "ทิศเหนือ";
  if (a < 67.5) return "ทิศตะวันออกเฉียงเหนือ";
  if (a < 112.5) return "ทิศตะวันออก";
  if (a < 157.5) return "ทิศตะวันออกเฉียงใต้";
  if (a < 202.5) return "ทิศใต้";
  if (a < 247.5) return "ทิศตะวันตกเฉียงใต้";
  if (a < 292.5) return "ทิศตะวันตก";
  return "ทิศตะวันตกเฉียงเหนือ";
}

export type RoofOrientationSummary = {
  directionLabel: string;
  relativeYieldPercent: number;
  peakWindowLabel: string;
  adviceTh: string;
};

export function estimateRoofOrientationSummary(input: {
  latitude: number;
  longitude: number;
  roofAzimuthDeg: number;
  roofTiltDeg: number;
}): RoofOrientationSummary {
  const sampleDays = [20, 80, 140, 172, 230, 266, 320, 355];
  let roofTotal = 0;
  let optimalTotal = 0;
  let morning = 0;
  let midday = 0;
  let afternoon = 0;

  for (const dayOfYear of sampleDays) {
    for (let h = 6; h <= 18; h += 0.5) {
      const w = computePlaneOfArrayWeight({
        latitude: input.latitude,
        longitude: input.longitude,
        dayOfYear,
        localHours: h,
        roofAzimuthDeg: input.roofAzimuthDeg,
        roofTiltDeg: input.roofTiltDeg,
      });
      const opt = computePlaneOfArrayWeight({
        latitude: input.latitude,
        longitude: input.longitude,
        dayOfYear,
        localHours: h,
        roofAzimuthDeg: 180,
        roofTiltDeg: 12,
      });
      roofTotal += w;
      optimalTotal += opt;
      if (h < 11) morning += w;
      else if (h <= 13.5) midday += w;
      else afternoon += w;
    }
  }

  const relativeYieldPercent =
    optimalTotal > 0 ? Math.min(104, Math.round((roofTotal / optimalTotal) * 100)) : 100;
  const directionLabel = directionLabelTh(input.roofAzimuthDeg);

  const a = ((input.roofAzimuthDeg % 360) + 360) % 360;
  let peakWindowLabel = "กลางวัน 10:30–14:30 น.";
  let adviceTh = "ทิศนี้รับแสงได้สมดุลตลอดทั้งวัน เหมาะกับบ้านและร้านค้าทั่วไป";

  if (a >= 45 && a < 135) {
    peakWindowLabel = "ช่วงเช้า 08:30–11:30 น.";
    adviceTh = "รับแดดช่วงเช้าเด่น เหมาะกับบ้านหรือร้านที่เปิดแอร์/อุปกรณ์ตั้งแต่เช้า";
  } else if (a > 225 && a <= 315) {
    peakWindowLabel = "ช่วงบ่าย 13:00–16:30 น.";
    adviceTh = "รับแดดช่วงบ่ายเด่น ตรงกับช่วงแอร์ทำงานหนักในตอนบ่าย";
  } else if (a >= 135 && a <= 225) {
    peakWindowLabel = "กลางวัน 10:00–15:00 น.";
    adviceTh = "ทิศที่ดีที่สุดสำหรับประเทศไทย ได้พลังงานรวมสูงสุดตลอดทั้งปี";
  } else if (afternoon > morning * 1.15) {
    peakWindowLabel = "กลางวัน–บ่าย 11:00–15:30 น.";
    adviceTh = "มุมเอียงต่ำในไทยยังรับแดดได้ดี แต่ผลผลิตจะน้อยกว่าทิศใต้เล็กน้อย";
  } else if (morning > afternoon * 1.15) {
    peakWindowLabel = "เช้า–กลางวัน 09:00–13:30 น.";
    adviceTh = "มุมเอียงต่ำในไทยยังรับแดดได้ดี แต่ผลผลิตจะน้อยกว่าทิศใต้เล็กน้อย";
  } else {
    peakWindowLabel = "กลางวัน 10:30–14:30 น.";
    adviceTh =
      input.roofTiltDeg <= 15
        ? "หลังคาลาดน้อยในไทยยังรับแดดทิศเหนือได้ดี (หน้าร้อนดวงอาทิตย์อ้อมเหนือ)"
        : "หลังคาชันหันเหนือจะเสียผลผลิตช่วงฤดูหนาว แนะนำลดมุมเอียงหรือหันทิศใต้";
  }

  return {
    directionLabel,
    relativeYieldPercent,
    peakWindowLabel,
    adviceTh,
  };
}

/**
 * Geodesic spherical polygon area in square meters.
 */
export function computePolygonAreaSqm(points: GeoCoord[]): number {
  if (points.length < 3) return 0;
  const earthRadiusM = 6_371_000;
  let total = 0;
  for (let i = 0; i < points.length; i += 1) {
    const p1 = points[i]!;
    const p2 = points[(i + 1) % points.length]!;
    const lon1 = p1.lon * DEG2RAD;
    const lon2 = p2.lon * DEG2RAD;
    const lat1 = p1.lat * DEG2RAD;
    const lat2 = p2.lat * DEG2RAD;
    total += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }
  return Math.abs((total * earthRadiusM * earthRadiusM) / 2);
}

export function estimateMaxPanelsFromRoofArea(
  areaSqm: number,
  panelWatt = 550,
): { usableAreaSqm: number; maxPanels: number; maxKwp: number } {
  if (!Number.isFinite(areaSqm) || areaSqm <= 0) {
    return { usableAreaSqm: 0, maxPanels: 0, maxKwp: 0 };
  }
  const usableAreaSqm = Math.round(areaSqm * 0.78 * 10) / 10;
  const areaPerPanelSqm = 2.58; // Typical 550W mono half-cut panel (~2.28m × 1.13m)
  const maxPanels = Math.floor(usableAreaSqm / areaPerPanelSqm);
  const maxKwp = Math.round(((maxPanels * panelWatt) / 1000) * 10) / 10;
  return { usableAreaSqm, maxPanels, maxKwp };
}

/**
 * Typical Thailand turnkey residential rooftop solar pricing (THB, including inverter/mounting/install).
 */
export function estimateThaiTurnkeyCapexThb(systemSizeKwp: number): number {
  const kw = Math.max(1, Number.isFinite(systemSizeKwp) ? systemSizeKwp : 5);
  const perKwp =
    kw <= 3.5 ? 34_000 : kw <= 6 ? 30_000 : kw <= 10 ? 27_000 : 25_000;
  return Math.max(95_000, Math.round((kw * perKwp) / 1000) * 1000);
}

/**
 * Screening monthly specific yield (kWh/kWp/month) by Thai solar region,
 * used when live PVGIS site data is unavailable.
 */
export function estimateThaiRegionalMonthlyYieldKwhPerKwp(input?: {
  latitude?: number | undefined;
  longitude?: number | undefined;
  province?: string | undefined;
}): { monthlySpecificYieldKwhPerKwp: number[]; regionLabelTh: string } {
  const hasCoords =
    input?.latitude !== undefined &&
    input?.longitude !== undefined &&
    Number.isFinite(input.latitude) &&
    Number.isFinite(input.longitude);
  const coords = hasCoords
    ? { lat: input!.latitude!, lon: input!.longitude! }
    : getThaiProvinceCoordinates(input?.province);

  const { lat, lon } = coords;
  if (lat >= 14.3 && lon >= 101.6) {
    return {
      regionLabelTh: "ภาคตะวันออกเฉียงเหนือ",
      monthlySpecificYieldKwhPerKwp: [
        124, 126, 136, 134, 124, 114, 110, 108, 112, 120, 120, 122,
      ],
    };
  }
  if (lat >= 17.2 && lon < 101.6) {
    return {
      regionLabelTh: "ภาคเหนือ",
      monthlySpecificYieldKwhPerKwp: [
        120, 126, 136, 134, 120, 106, 102, 102, 110, 116, 114, 116,
      ],
    };
  }
  if (lat < 11.5) {
    return {
      regionLabelTh: "ภาคใต้",
      monthlySpecificYieldKwhPerKwp: [
        110, 120, 132, 126, 112, 108, 108, 108, 104, 100, 90, 92,
      ],
    };
  }
  if (lat < 14.0 && lon >= 101.0) {
    return {
      regionLabelTh: "ภาคตะวันออก",
      monthlySpecificYieldKwhPerKwp: [
        116, 120, 128, 124, 114, 106, 102, 104, 106, 112, 112, 114,
      ],
    };
  }
  return {
    regionLabelTh: "ภาคกลางและกรุงเทพฯ",
    monthlySpecificYieldKwhPerKwp: [
      112, 118, 126, 124, 118, 108, 104, 106, 110, 112, 108, 106,
    ],
  };
}
