/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useRef, useEffect } from 'react';

const InteractiveBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    let animationFrameId: number;

    const particles: Particle[] = [];
    const particleCount = Math.floor((width * height) / 20000);
    const connectionDistance = 150;
    const particleColor = 'rgba(255, 255, 255, 0.7)';

    const interactionPoint = {
      x: -1000,
      y: -1000,
      radius: 200,
    };

    class Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;

      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.3; // Slow horizontal drift
        this.vy = Math.random() * 1.5 + 0.5; // Main downward speed
        this.radius = Math.random() * 1.5 + 0.5;
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;

        if (this.x < 0 || this.x > width) this.vx *= -1;
        if (this.y > height) {
            this.y = 0;
            this.x = Math.random() * width;
        }
      }

      draw() {
        if (!ctx) return;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = particleColor;
        ctx.fill();
      }
    }

    const init = () => {
      particles.length = 0;
      for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
      }
    };

    const connect = () => {
        if (!ctx) return;

        for (let i = 0; i < particles.length; i++) {
            // Particle to particle connections (flickering lightning)
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < connectionDistance && Math.random() > 0.95) {
                    const opacity = (1 - distance / connectionDistance) * (Math.random() * 0.6 + 0.2);
                    ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
                    ctx.lineWidth = Math.random() * 1.2;
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }

            // Particle to interaction point connections (main strike)
            const dxMouse = particles[i].x - interactionPoint.x;
            const dyMouse = particles[i].y - interactionPoint.y;
            const distanceMouse = Math.sqrt(dxMouse * dxMouse + dyMouse * dyMouse);

            if (distanceMouse < interactionPoint.radius) {
                const opacity = Math.max(0, 1 - distanceMouse / interactionPoint.radius);

                ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * 0.9})`;
                ctx.lineWidth = 1.5 * opacity;
                ctx.beginPath();
                ctx.moveTo(particles[i].x, particles[i].y);
                ctx.lineTo(interactionPoint.x, interactionPoint.y);
                ctx.stroke();
            }
        }
    };

    const animate = () => {
      if (!ctx) return;
      // Matrix-style fade effect
      ctx.fillStyle = 'rgba(10, 10, 10, 0.15)';
      ctx.fillRect(0, 0, width, height);


      for (const particle of particles) {
        particle.update();
        particle.draw();
      }
      
      connect();

      animationFrameId = requestAnimationFrame(animate);
    };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      init();
    };

    const handleMouseMove = (e: MouseEvent) => {
        interactionPoint.x = e.clientX;
        interactionPoint.y = e.clientY;
    };
    
    const handleMouseOut = () => {
        interactionPoint.x = -1000;
        interactionPoint.y = -1000;
    };
    
    const handleTouchMove = (e: TouchEvent) => {
        if (e.touches.length > 0) {
            interactionPoint.x = e.touches[0].clientX;
            interactionPoint.y = e.touches[0].clientY;
        }
    };
    
    const handleTouchEnd = () => {
        interactionPoint.x = -1000;
        interactionPoint.y = -1000;
    };


    init();
    animate();

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseout', handleMouseOut);
    window.addEventListener('touchstart', handleTouchMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);


    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseout', handleMouseOut);
      window.removeEventListener('touchstart', handleTouchMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ position: 'fixed', top: 0, left: 0, zIndex: 0, pointerEvents: 'none' }} />;
};

export default InteractiveBackground;