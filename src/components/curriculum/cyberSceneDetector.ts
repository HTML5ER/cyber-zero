/**
 * Archetype detector for CyberVisualScene tactical simulations.
 * Maps any lesson title or visual description to one of the 8 specialized blueprints.
 */

export type SceneArchetype =
  | 'worm_vs_virus'
  | 'career_tree'
  | 'stuxnet_scada'
  | 'encapsulation_osi'
  | 'arp_mitm'
  | 'ssh_pivoting'
  | 'privesc_token'
  | 'perimeter_soc';

export interface BlueprintProps {
  activeStageIdx: number;
  totalStages: number;
  isPlaying: boolean;
  lessonTitle?: string;
}

export function detectSceneArchetype(
  lessonTitle?: string,
  visualDescription?: string
): SceneArchetype {
  const fullText = `${lessonTitle || ''} ${visualDescription || ''}`.toLowerCase();

  // Rule 1: Stuxnet & SCADA ICS
  if (/stuxnet|scada|натанз|центрифуг|step\s*7|wincc|плк|air-gap/i.test(fullText)) {
    return 'stuxnet_scada';
  }

  // Rule 2: Worm vs Virus (split-screen WannaCry)
  // Stripped standalone \b445\b|\bsmb\b to avoid stealing Pass-the-Hash / LAPS / NetExec lessons
  if (/wannacry|eternalblue|ms17-010|раздел[её]нный экран|вирус.*червь|червь.*вирус/i.test(fullText)) {
    return 'worm_vs_virus';
  }

  // Rule 3: Infosec Career Matrix (NICE Framework)
  // Stripped standalone 'purple team' to avoid intercepting Module 10 Purple Team operational lessons
  if (/карьерн|nice framework|эволюци.*специалист|карта эволюции|дорожная карта сертификац/i.test(fullText)) {
    return 'career_tree';
  }

  // Rule 4: SSH Pivoting & SOCKS5 Tunneling
  if (/ssh\s+-d|pivoting|socks5|proxychains|jump\s*host|туннел/i.test(fullText)) {
    return 'ssh_pivoting';
  }

  // Rule 5: Privilege Escalation & Tokens (Linux cap_setuid, Windows SeImpersonate/GodPotato, Meterpreter, Pass-the-Hash/LAPS)
  if (/privesc|эскалац|getcap|cap_setuid|seimpersonate|godpotato|meterpreter|pass-the-hash|netexec|laps|миграци.*процесс|токен.*олицетворен/i.test(fullText)) {
    return 'privesc_token';
  }

  // Rule 6: OSI / TCP-IP Encapsulation pipeline & Wireless / OAuth flows
  if (/модел[ьи]\s+osi|инкапсуляц|l7.*l1|l1.*l7|wireshark|deauth|4-way handshake|wpa3|wpa2|dragonfly|oauth/i.test(fullText)) {
    return 'encapsulation_osi';
  }

  // Rule 7: ARP Spoofing, MITM & Email Authentication (SPF / DKIM / DMARC)
  if (/arp|mitm|arpspoof|gratuitous\s*arp|отравлен.*arp|подмен.*кэш|spf|dkim|dmarc|smtp/i.test(fullText)) {
    return 'arp_mitm';
  }

  // Rule 8: Perimeter Security, IDS/IPS, WAF, SOC Incident Timeline & Fallback
  if (/ids|ips|soc|siem|soar|edr|ngfw|файрвол|периметр|152-фз|gdpr|таймлайн.*soc|nist csf|изоляци.*хост|дамп оз|proftpd|min-rtt-timeout|2121/i.test(fullText)) {
    return 'perimeter_soc';
  }

  return 'perimeter_soc';
}
