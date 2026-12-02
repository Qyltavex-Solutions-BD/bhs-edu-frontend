'use client';

import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import type { Achievement } from '@/src/types/entities';
import { AchievementType } from '@/src/types/enums';
import { StarsMasonryAlbum } from '@/src/components/shared/StarsMasonryAlbum';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

interface HomeStarsSectionProps {
  achievements: Achievement[];
}

export function HomeStarsSection({ achievements }: HomeStarsSectionProps) {
  const institutionStars = useMemo(() => {
    return (achievements ?? [])
      .filter(
        (a) =>
          a.isPublished &&
          (a.type === AchievementType.STUDENT_STAR || a.type === AchievementType.NOTABLE_ALUMNI)
      )
      .slice(0, 6);
  }, [achievements]);

  if (institutionStars.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.45, ease: EASE_OUT }}
    >
      <StarsMasonryAlbum stars={institutionStars} />
    </motion.section>
  );
}
