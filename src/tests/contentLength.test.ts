import { describe, expect, it } from 'vitest';
import { CURRICULUM_MODULES_LIST } from '../data/curriculumRegistry';

const MAX_CONTENT_LENGTH = 500;
const MAX_BULLET_LENGTH = 500;

describe('Curriculum Content Length Budget (all registered modules)', () => {
  it('ensures all core and branch curriculum modules are loaded', () => {
    expect(CURRICULUM_MODULES_LIST.length).toBeGreaterThanOrEqual(16);
  });

  it(`keeps every theory screen.content <= ${MAX_CONTENT_LENGTH} chars and every screen.bullets item <= ${MAX_BULLET_LENGTH} chars`, () => {
    const violations: string[] = [];

    for (const mod of CURRICULUM_MODULES_LIST) {
      for (const lesson of mod.lessons) {
        for (const screen of lesson.screens) {
          if (screen.content.length > MAX_CONTENT_LENGTH) {
            violations.push(
              `${mod.moduleId} / ${lesson.lessonId} / ${screen.screenId} / content: ${screen.content.length} chars (max ${MAX_CONTENT_LENGTH})`,
            );
          }

          if (screen.bullets) {
            screen.bullets.forEach((bullet, idx) => {
              if (bullet.length > MAX_BULLET_LENGTH) {
                violations.push(
                  `${mod.moduleId} / ${lesson.lessonId} / ${screen.screenId} / bullets[${idx}]: ${bullet.length} chars (max ${MAX_BULLET_LENGTH})`,
                );
              }
            });
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
