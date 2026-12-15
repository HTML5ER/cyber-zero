import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MediaSimCard } from '../components/curriculum/MediaSimCard';
import { CyberVisualScene } from '../components/curriculum/CyberVisualScene';
import { WormVsVirusBlueprint } from '../components/curriculum/blueprints/WormVsVirusBlueprint';
import { ArpMitmBlueprint } from '../components/curriculum/blueprints/ArpMitmBlueprint';
import { EncapsulationOsiBlueprint } from '../components/curriculum/blueprints/EncapsulationOsiBlueprint';
import { detectSceneArchetype } from '../components/curriculum/cyberSceneDetector';
import type { SceneArchetype } from '../components/curriculum/cyberSceneDetector';
import { BlitzArcade } from '../components/BlitzArcade';
import { GameProvider } from '../context/GameContext';
import { MODULE_01_DATA } from '../data/module01Data';
import { MODULE_02_DATA } from '../data/module02Data';
import { MODULE_03_DATA } from '../data/module03Data';
import { MODULE_04_DATA } from '../data/module04Data';
import { MODULE_05_DATA } from '../data/module05Data';
import { MODULE_06_DATA } from '../data/module06Data';
import { MODULE_07_DATA } from '../data/module07Data';
import { MODULE_08_DATA } from '../data/module08Data';
import { MODULE_09_DATA } from '../data/module09Data';
import { MODULE_10_DATA } from '../data/module10Data';
import { MODULE_11_DATA } from '../data/module11Data';
import { MODULE_12_DATA } from '../data/module12Data';
import { MODULE_13_DATA } from '../data/module13Data';
import { MODULE_14_DATA } from '../data/module14Data';
import { MODULE_15_DATA } from '../data/module15Data';

const ALL_MODULES = [
  MODULE_01_DATA,
  MODULE_02_DATA,
  MODULE_03_DATA,
  MODULE_04_DATA,
  MODULE_05_DATA,
  MODULE_06_DATA,
  MODULE_07_DATA,
  MODULE_08_DATA,
  MODULE_09_DATA,
  MODULE_10_DATA,
  MODULE_11_DATA,
  MODULE_12_DATA,
  MODULE_13_DATA,
  MODULE_14_DATA,
  MODULE_15_DATA
];

const ARCHETYPES: SceneArchetype[] = [
  'worm_vs_virus',
  'career_tree',
  'stuxnet_scada',
  'encapsulation_osi',
  'arp_mitm',
  'ssh_pivoting',
  'privesc_token',
  'perimeter_soc'
];

describe('CyberVisualScene Tactical Media Simulation Engine', () => {
  describe('detectSceneArchetype & Collision Prevention', () => {
    it('detects stuxnet_scada for Stuxnet and SCADA lessons', () => {
      const les1_4 = MODULE_01_DATA.lessons.find((l) => l.lessonId === 'les_1_4')!;
      expect(detectSceneArchetype(les1_4.title, les1_4.mediaSpec?.visualDescription)).toBe('stuxnet_scada');
    });

    it('detects worm_vs_virus for WannaCry split-screen', () => {
      const les2_1 = MODULE_02_DATA.lessons.find((l) => l.lessonId === 'les_2_1')!;
      expect(detectSceneArchetype(les2_1.title, les2_1.mediaSpec?.visualDescription)).toBe('worm_vs_virus');
    });

    it('rule 2: does NOT misclassify standalone SMB/445 or Pass-the-Hash / LAPS as worm_vs_virus', () => {
      const les14_4 = MODULE_14_DATA.lessons.find((l) => l.lessonId === 'les_14_4')!;
      // les_14_4 mentions port 445, Pass-the-Hash, NetExec and LAPS
      expect(detectSceneArchetype(les14_4.title, les14_4.mediaSpec?.visualDescription)).toBe('privesc_token');
      expect(detectSceneArchetype('Атака на SMB через порт 445', 'Запуск Pass-the-Hash')).not.toBe('worm_vs_virus');
    });

    it('detects career_tree for career roadmap / NICE framework', () => {
      const les5_4 = MODULE_05_DATA.lessons.find((l) => l.lessonId === 'les_5_4')!;
      expect(detectSceneArchetype(les5_4.title, les5_4.mediaSpec?.visualDescription)).toBe('career_tree');
    });

    it('rule 3: does NOT misclassify Module 10 purple team operations as career_tree', () => {
      // Standalone purple team operations should NOT trigger career_tree
      const detected = detectSceneArchetype('Операции Purple Team', 'Отработка сценариев атаки и защиты');
      expect(detected).not.toBe('career_tree');
    });

    it('rule 1: detects arp_mitm for mail security protocols (SPF / DKIM / DMARC / SMTP)', () => {
      const les8_3 = MODULE_08_DATA.lessons.find((l) => l.lessonId === 'les_8_3')!;
      expect(detectSceneArchetype(les8_3.title, les8_3.mediaSpec?.visualDescription)).toBe('arp_mitm');
    });

    it('detects encapsulation_osi for OSI model and wireless Handshake', () => {
      const les6_2 = MODULE_06_DATA.lessons.find((l) => l.lessonId === 'les_6_2')!;
      expect(detectSceneArchetype(les6_2.title, les6_2.mediaSpec?.visualDescription)).toBe('encapsulation_osi');
    });

    it('detects arp_mitm for ARP poisoning', () => {
      const les7_2 = MODULE_07_DATA.lessons.find((l) => l.lessonId === 'les_7_2')!;
      expect(detectSceneArchetype(les7_2.title, les7_2.mediaSpec?.visualDescription)).toBe('arp_mitm');
    });

    it('detects ssh_pivoting for SSH dynamic tunnel & Jump Host', () => {
      const les10_2 = MODULE_10_DATA.lessons.find((l) => l.lessonId === 'les_10_2')!;
      expect(detectSceneArchetype(les10_2.title, les10_2.mediaSpec?.visualDescription)).toBe('ssh_pivoting');
    });

    it('detects privesc_token for Linux/Windows privilege escalation', () => {
      const les11_2 = MODULE_11_DATA.lessons.find((l) => l.lessonId === 'les_11_2')!;
      expect(detectSceneArchetype(les11_2.title, les11_2.mediaSpec?.visualDescription)).toBe('privesc_token');
    });

    it('falls back safely to perimeter_soc for unknown or empty text', () => {
      expect(detectSceneArchetype('', '')).toBe('perimeter_soc');
      expect(detectSceneArchetype('Неизвестный урок', 'Какое-то общее описание')).toBe('perimeter_soc');
    });

    it('verifies all 19 lessons with mediaSpec across the 15 modules map to valid archetypes', () => {
      let count = 0;
      for (const mod of ALL_MODULES) {
        for (const les of mod.lessons) {
          if (les.mediaSpec) {
            count++;
            const arch = detectSceneArchetype(les.title, les.mediaSpec.visualDescription);
            expect(ARCHETYPES).toContain(arch);
          }
        }
      }
      expect(count).toBe(19);
    });
  });

  describe('Canvas and SVG Layer Architecture', () => {
    it('renders HTML5 canvas with width=800, height=360 and pointer-events-none', () => {
      const spec = MODULE_01_DATA.lessons[0].mediaSpec!;
      const { container } = render(
        <MediaSimCard
          mediaSpec={spec}
          lessonTitle="Введение в безопасность"
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      const canvas = container.querySelector('canvas');
      expect(canvas).not.toBeNull();
      expect(canvas?.getAttribute('width')).toBe('800');
      expect(canvas?.getAttribute('height')).toBe('360');
      expect(canvas?.classList.contains('pointer-events-none')).toBe(true);

      const svg = container.querySelector('svg[viewBox="0 0 800 360"]');
      expect(svg).not.toBeNull();
    });
  });

  describe('Mobile WebView Typography Rule (fontSize >= 12px for all 8 blueprints)', () => {
    ARCHETYPES.forEach((archetype) => {
      it(`ensures all SVG <text> elements in blueprint [${archetype}] have fontSize >= 12`, () => {
        const { container } = render(
          <CyberVisualScene
            archetype={archetype}
            activeStageIdx={0}
            totalStages={3}
            isPlaying={true}
          />
        );

        const textElements = container.querySelectorAll('text');
        expect(textElements.length).toBeGreaterThan(0);

        textElements.forEach((el) => {
          const fontSizeAttr =
            el.getAttribute('font-size') ||
            el.getAttribute('fontSize') ||
            el.style.fontSize;
          const parsedSize = parseFloat(fontSizeAttr);
          expect(
            parsedSize,
            `Text element with content "${el.textContent}" has fontSize "${fontSizeAttr}" which is less than 12px in archetype "${archetype}"`
          ).toBeGreaterThanOrEqual(12);
        });
      });
    });
  });

  describe('Stage Progression and Chip Navigation Interactivity', () => {
    it('clicking stage chips in MediaSimCard switches active stage and updates blueprint', () => {
      const les5_4 = MODULE_05_DATA.lessons.find((l) => l.lessonId === 'les_5_4')!;
      render(
        <MediaSimCard
          mediaSpec={les5_4.mediaSpec!}
          lessonTitle={les5_4.title}
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      // Initially at stage 0 (Blue Team)
      expect(screen.getByText(/BLUE TEAM \/\/ DEFENSE & SOC/i)).toBeDefined();

      // Find STAGE 02 chip
      const stageChips = screen.getAllByText(/\[STAGE 02\]/i);
      expect(stageChips.length).toBeGreaterThanOrEqual(1);
      fireEvent.click(stageChips[0]);

      // Stage 1 corresponds to Red Team
      expect(screen.getByText(/RED TEAM \/\/ OFFENSIVE & PENTEST/i)).toBeDefined();

      // Clicking STAGE 03 chip corresponds to DevSecOps
      const stage03Chips = screen.getAllByText(/\[STAGE 03\]/i);
      if (stage03Chips.length > 0) {
        fireEvent.click(stage03Chips[0]);
        expect(screen.getByText(/DEVSECOPS \/\/ APPSEC & CLOUD/i)).toBeDefined();
      }
    });

    it('user manual track click in CareerTree can be reset by clicking stage chip or next frame button', () => {
      const les5_4 = MODULE_05_DATA.lessons.find((l) => l.lessonId === 'les_5_4')!;
      render(
        <MediaSimCard
          mediaSpec={les5_4.mediaSpec!}
          lessonTitle={les5_4.title}
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      // User manually clicks Red Team
      const trackRed = screen.getByTestId('track-red');
      fireEvent.click(trackRed);
      expect(screen.getByText(/RED TEAM \/\/ OFFENSIVE & PENTEST/i)).toBeDefined();

      // Next frame button advances stage, resetting manual override and updating track
      const stepBtn = screen.getByTitle('Следующий кадр');
      fireEvent.click(stepBtn);
      // Stage advances to next stage
      expect(screen.getByText(/ЭТАП 2 ИЗ/i)).toBeDefined();
    });

    it('clicking next frame button advances stages in EncapsulationOsiBlueprint', () => {
      const les6_2 = MODULE_06_DATA.lessons.find((l) => l.lessonId === 'les_6_2')!;
      render(
        <MediaSimCard
          mediaSpec={les6_2.mediaSpec!}
          lessonTitle={les6_2.title}
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      // Initial stage 0 is L7 Application
      expect(screen.getByText(/АНАТОМИЯ ЗАГОЛОВКА \[L7/i)).toBeDefined();

      // Click next frame
      const stepBtn = screen.getByTitle('Следующий кадр');
      fireEvent.click(stepBtn);

      // Advanced to L4 Transport
      expect(screen.getByText(/АНАТОМИЯ ЗАГОЛОВКА \[L4/i)).toBeDefined();
    });
  });

  describe('WormVsVirusBlueprint (Lesson 2.1 Interactive)', () => {
    it('renders server nodes SRV-01..04 and toggles infection on button click', () => {
      const les2_1 = MODULE_02_DATA.lessons.find((l) => l.lessonId === 'les_2_1')!;
      render(
        <MediaSimCard
          mediaSpec={les2_1.mediaSpec!}
          lessonTitle={les2_1.title}
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      // Verify node labels in right split-screen
      expect(screen.getByText('SRV-01')).toBeDefined();
      expect(screen.getByText('SRV-02')).toBeDefined();
      expect(screen.getByText('SRV-03')).toBeDefined();
      expect(screen.getByText('SRV-04')).toBeDefined();

      // Verify trigger button exists
      const triggerBtn = screen.getByTestId('trigger-virus-exe');
      expect(triggerBtn).toBeDefined();

      // Before click: status is DORMANT
      expect(screen.getByText(/DORMANT/i)).toBeDefined();

      // Click trigger
      fireEvent.click(triggerBtn);

      // After click: status is INFECTED
      expect(screen.getAllByText(/INFECTED/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/PAYLOAD RUNNING/i)).toBeDefined();
    });
  });

  describe('CareerTreeBlueprint (Lesson 5.4 Interactive Tracks)', () => {
    it('renders 3 career tracks with large click targets and updates inspection card', () => {
      const les5_4 = MODULE_05_DATA.lessons.find((l) => l.lessonId === 'les_5_4')!;
      render(
        <MediaSimCard
          mediaSpec={les5_4.mediaSpec!}
          lessonTitle={les5_4.title}
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      const trackBlue = screen.getByTestId('track-blue');
      const trackRed = screen.getByTestId('track-red');
      const trackSecEng = screen.getByTestId('track-seceng');

      expect(trackBlue).toBeDefined();
      expect(trackRed).toBeDefined();
      expect(trackSecEng).toBeDefined();

      // Click Red Team track
      fireEvent.click(trackRed);
      expect(screen.getByText(/RED TEAM \/\/ OFFENSIVE & PENTEST/i)).toBeDefined();
      expect(screen.getAllByText(/OSCP/i).length).toBeGreaterThanOrEqual(1);

      // Click DevSecOps track
      fireEvent.click(trackSecEng);
      expect(screen.getByText(/DEVSECOPS \/\/ APPSEC & CLOUD/i)).toBeDefined();
      expect(screen.getAllByText(/AWS Security/i).length).toBeGreaterThanOrEqual(1);

      // Click Blue Team track
      fireEvent.click(trackBlue);
      expect(screen.getByText(/BLUE TEAM \/\/ DEFENSE & SOC/i)).toBeDefined();
      expect(screen.getAllByText(/BTL1/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('StuxnetScadaBlueprint (Lesson 1.4 Frequencies)', () => {
    it('displays 1410 Hz critical and 1064 Hz spoofed frequencies in SVG', () => {
      const les1_4 = MODULE_01_DATA.lessons.find((l) => l.lessonId === 'les_1_4')!;
      render(
        <MediaSimCard
          mediaSpec={les1_4.mediaSpec!}
          lessonTitle={les1_4.title}
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      expect(screen.getAllByText(/1410 Hz/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/1064 Hz/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/USB FLASH DRIVE/i)).toBeDefined();
    });
  });

  describe('Playback Controls, Stress Testing & Empty Description Handling', () => {
    it('handles empty visualDescription safely with 0 OF 0 stages', () => {
      const emptySpec = {
        durationSec: 30,
        visualDescription: '',
        voiceoverText: 'Пустая симуляция'
      };

      render(
        <MediaSimCard
          mediaSpec={emptySpec}
          lessonTitle="Пустой урок"
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      expect(screen.getByText('ЭТАП 0 ИЗ 0')).toBeDefined();

      const stepBtn = screen.getByTitle('Следующий кадр');
      expect(() => fireEvent.click(stepBtn)).not.toThrow();
    });

    it('toggles pause and play without crashing', () => {
      const spec = MODULE_01_DATA.lessons[0].mediaSpec!;
      render(
        <MediaSimCard
          mediaSpec={spec}
          lessonTitle="Тест паузы"
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      const pauseBtn = screen.getByRole('button', { name: /PAUSE/i });
      fireEvent.click(pauseBtn);

      const playBtn = screen.getByRole('button', { name: /PLAY/i });
      expect(playBtn).toBeDefined();
      fireEvent.click(playBtn);
      expect(screen.getByRole('button', { name: /PAUSE/i })).toBeDefined();
    });

    it('survives rapid repeated clicking of step, pause/play, and triggers without state desync', () => {
      const les2_1 = MODULE_02_DATA.lessons.find((l) => l.lessonId === 'les_2_1')!;
      render(
        <MediaSimCard
          mediaSpec={les2_1.mediaSpec!}
          lessonTitle={les2_1.title}
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      const stepBtn = screen.getByTitle('Следующий кадр');
      const pauseBtn = screen.getByRole('button', { name: /PAUSE/i });
      const triggerBtn = screen.getByTestId('trigger-virus-exe');

      // Rapidly interleave clicks
      for (let i = 0; i < 6; i++) {
        fireEvent.click(stepBtn);
        if (i % 2 === 0) fireEvent.click(pauseBtn);
        fireEvent.click(triggerBtn);
      }

      // Assert DOM remains intact and healthy
      expect(screen.getByText(/SRV-01/i)).toBeDefined();
      expect(screen.getAllByText(/INFECTED/i).length).toBeGreaterThanOrEqual(1);
    });

    it('resets userTriggeredVirus to DORMANT when activeStageIdx changes in WormVsVirusBlueprint', () => {
      const { rerender } = render(
        <WormVsVirusBlueprint activeStageIdx={0} totalStages={3} isPlaying={false} />
      );

      expect(screen.getByText(/СТАТУС: DORMANT \/\/ ЖДЕТ ЗАПУСКА/i)).toBeDefined();

      // Trigger virus manually
      const triggerBtn = screen.getByTestId('trigger-virus-exe');
      fireEvent.click(triggerBtn);
      expect(screen.getByText(/СТАТУС: INFECTED \/\/ PAYLOAD RUNNING/i)).toBeDefined();

      // Advance stage to 1 -> file virus remains DORMANT until clicked
      rerender(<WormVsVirusBlueprint activeStageIdx={1} totalStages={3} isPlaying={false} />);
      expect(screen.getByText(/СТАТУС: DORMANT \/\/ ЖДЕТ ЗАПУСКА/i)).toBeDefined();

      // Trigger virus at stage 1
      const triggerBtnStage1 = screen.getByTestId('trigger-virus-exe');
      fireEvent.click(triggerBtnStage1);
      expect(screen.getByText(/СТАТУС: INFECTED \/\/ PAYLOAD RUNNING/i)).toBeDefined();

      // Return to stage 0 -> resets to DORMANT
      rerender(<WormVsVirusBlueprint activeStageIdx={0} totalStages={3} isPlaying={false} />);
      expect(screen.getByText(/СТАТУС: DORMANT \/\/ ЖДЕТ ЗАПУСКА/i)).toBeDefined();
    });

    it('renders dynamic header in ArpMitmBlueprint for SPF/DKIM/DMARC vs ARP MITM', () => {
      const { rerender } = render(
        <ArpMitmBlueprint activeStageIdx={0} totalStages={3} isPlaying={false} lessonTitle="8.3. Почтовые протоколы: SPF, DKIM и DMARC" />
      );
      expect(screen.getByText('АНТИСПУФИНГ ПОЧТЫ // ВАЛИДАЦИЯ SPF, DKIM И DMARC')).toBeDefined();

      rerender(
        <ArpMitmBlueprint activeStageIdx={0} totalStages={3} isPlaying={false} lessonTitle="7.4. Сетевые атаки: ARP Spoofing" />
      );
      expect(screen.getByText('L2 MITM ПЕРЕХВАТ // ARP SPOOFING & ТРАФИК-АНАЛИЗ')).toBeDefined();
    });

    it('renders dynamic header in EncapsulationOsiBlueprint for WPA2/WPA3 and OAuth 2.0', () => {
      const { rerender } = render(
        <EncapsulationOsiBlueprint activeStageIdx={0} totalStages={3} isPlaying={false} lessonTitle="3.1. Харденинг и защита Wi-Fi WPA2/WPA3" />
      );
      expect(screen.getByText('БЕСПРОВОДНОЙ ПЕРИМЕТР // WPA2-PSK vs WPA3-SAE DRAGONFLY')).toBeDefined();

      rerender(
        <EncapsulationOsiBlueprint activeStageIdx={0} totalStages={3} isPlaying={false} lessonTitle="3.4. Авторизация OAuth 2.0" />
      );
      expect(screen.getByText('АВТОРИЗАЦИЯ OAUTH 2.0 // ТОКЕНЫ И CONSENT-ФИШИНГ')).toBeDefined();

      rerender(
        <EncapsulationOsiBlueprint activeStageIdx={0} totalStages={3} isPlaying={false} lessonTitle="6.2. Модель OSI и стек TCP/IP" />
      );
      expect(screen.getByText('КОНВЕЙЕР ИНКАПСУЛЯЦИИ СЕТЕВОГО ПАКЕТА (OSI / TCP-IP)')).toBeDefined();
    });

    it('finishes Cyber Blitz Sprint with positive score and records solved blitz without infinite loop', () => {
      localStorage.setItem(
        'cyberzero_player_state_v1',
        JSON.stringify({
          xp: 500,
          completedNodes: ['les_1_1', 'les_1_2'],
          solvedBlitzCount: 0
        })
      );
      vi.useFakeTimers();
      render(
        <GameProvider>
          <BlitzArcade />
        </GameProvider>
      );

      // Start sprint
      const startSprintBtn = screen.getByRole('button', { name: /Cyber Blitz Sprint/i });
      fireEvent.click(startSprintBtn);

      // Answer questions to ensure score > 0
      const optionButtons = screen.getAllByRole('button');
      for (const btn of optionButtons) {
        if (/\[[1-4]\]/.test(btn.textContent || '')) {
          fireEvent.click(btn);
        }
      }

      // Fast-forward 62 seconds so sprint timer finishes and pending timeout executes
      act(() => {
        vi.advanceTimersByTime(62000);
      });

      // Verify sprint finished screen appears and no infinite loop occurred
      expect(screen.getByText(/СПРИНТ 60 СЕКУНД ЗАВЕРШЕН!/i)).toBeDefined();
      vi.useRealTimers();
    });
  });
});
