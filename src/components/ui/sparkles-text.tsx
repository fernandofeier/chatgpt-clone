"use client";

import { CSSProperties, useEffect, useState } from "react";
import { motion } from "motion/react";
import * as React from "react";

interface Sparkle {
  id: string;
  x: string;
  y: string;
  color: string;
  delay: number;
  scale: number;
  lifespan: number;
}

interface SparklesTextProps {
  className?: string;
  children: React.ReactNode;
  sparklesCount?: number;
  colors?: {
    first: string;
    second: string;
  };
}

const cn = (...classes: (string | undefined | null | false)[]): string => {
  return classes.filter(Boolean).join(' ');
};

const SparkleComponent: React.FC<Sparkle> = ({ id, x, y, color, delay, scale }) => {
  return (
    <motion.svg
      key={id}
      className="pointer-events-none absolute z-20"
      initial={{ opacity: 0, left: x, top: y }}
      animate={{
        opacity: [0, 1, 0],
        scale: [0, scale, 0],
        rotate: [75, 120, 150],
      }}
      transition={{ duration: 2.0, repeat: Infinity, delay }}
      width="14"
      height="14"
      viewBox="0 0 21 21"
    >
      <path
        d="M9.82531 0.843845C10.0553 0.215178 10.9446 0.215178 11.1746 0.843845L11.8618 2.72026C12.4006 4.19229 12.3916 6.39157 13.5 7.5C14.6084 8.60843 16.8077 8.59935 18.2797 9.13822L20.1561 9.82534C20.7858 10.0553 20.7858 10.9447 20.1561 11.1747L18.2797 11.8618C16.8077 12.4007 14.6084 12.3916 13.5 13.5C12.3916 14.6084 12.4006 16.8077 11.8618 18.2798L11.1746 20.1562C10.9446 20.7858 10.0553 20.7858 9.82531 20.1562L9.13819 18.2798C8.59932 16.8077 8.60843 14.6084 7.5 13.5C6.39157 12.3916 4.19225 12.4007 2.72023 11.8618L0.843814 11.1747C0.215148 10.9447 0.215148 10.0553 0.843814 9.82534L2.72023 9.13822C4.19225 8.59935 6.39157 8.60843 7.5 7.5C8.60843 6.39157 8.59932 4.19229 9.13819 2.72026L9.82531 0.843845Z"
        fill={color}
      />
    </motion.svg>
  );
};

const SparklesText: React.FC<SparklesTextProps> = ({
  children,
  colors,
  className,
  sparklesCount = 1,
  ...props
}) => {
  // Força as cores azuis, ignorando qualquer cor passada via props
  const finalColors = { first: "#146EF5", second: "#0000FF" };
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);
  const [usedPositions, setUsedPositions] = useState<Set<string>>(new Set());

  useEffect(() => {
    const generateStar = (): Sparkle => {
      let starX: string;
      let starY: string;
      let positionKey: string;
      let attempts = 0;
      const maxAttempts = 20;

      // Tenta encontrar uma posição única
      do {
        const x = Math.random() * 100;
        const y = Math.random() * 100;
        starX = `${x.toFixed(1)}%`;
        starY = `${y.toFixed(1)}%`;
        positionKey = `${Math.floor(x / 10)}-${Math.floor(y / 10)}`;
        attempts++;
      } while (usedPositions.has(positionKey) && attempts < maxAttempts);

      const color = Math.random() > 0.5 ? finalColors.first : finalColors.second;
      const delay = Math.random() * 4;
      const scale = Math.random() * 0.6 + 0.2; // Reduzido de 1 + 0.3 para 0.6 + 0.2
      const lifespan = Math.random() * 15 + 8;
      const id = `${starX}-${starY}-${Date.now()}-${Math.random()}`;

      // Adiciona a posição ao conjunto de posições usadas
      setUsedPositions(prev => new Set(prev).add(positionKey));

      // Remove a posição após um tempo
      setTimeout(() => {
        setUsedPositions(prev => {
          const newSet = new Set(prev);
          newSet.delete(positionKey);
          return newSet;
        });
      }, 3000);

      return { id, x: starX, y: starY, color, delay, scale, lifespan };
    };

    const initializeStars = () => {
      const newSparkles = Array.from({ length: sparklesCount }, generateStar);
      setSparkles(newSparkles);
    };

    const updateStars = () => {
      setSparkles((currentSparkles) =>
        currentSparkles.map((star) => {
          if (star.lifespan <= 0) {
            return generateStar();
          } else {
            return { ...star, lifespan: star.lifespan - 0.05 };
          }
        }),
      );
    };

    initializeStars();
    const interval = setInterval(updateStars, 300); // Aumentado para 300ms para reduzir sobreposição

    return () => clearInterval(interval);
  }, [finalColors.first, finalColors.second, sparklesCount]);

  return (
    <div
      className={cn("text-4xl font-bold", className)}
      {...props}
      style={
        {
          "--sparkles-first-color": `${finalColors.first}`,
          "--sparkles-second-color": `${finalColors.second}`,
        } as CSSProperties
      }
    >
      <span className="relative inline-block">
        {sparkles.map((sparkle) => (
          <SparkleComponent key={sparkle.id} {...sparkle} />
        ))}
        <strong>{children}</strong>
      </span>
    </div>
  );
};

export { SparklesText };