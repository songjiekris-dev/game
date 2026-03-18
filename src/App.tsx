/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RotateCcw, Play, Settings2, Hash, X, Sparkles, Sun, Star, Maximize, Minimize, Square, PartyPopper, Volume2, VolumeX, Music, Gift, Plus, Trash2 } from 'lucide-react';

interface Prize {
  id: string;
  level: string;
  name: string;
  count: number;
}

interface HistoryItem {
  number: number;
  prize?: Prize;
  timestamp: number;
}

// Confetti particle component
const Confetti = () => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {[...Array(60)].map((_, i) => {
        const angle = Math.random() * Math.PI * 2;
        const velocity = Math.random() * 400 + 200;
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;
        
        return (
          <motion.div
            key={i}
            initial={{ 
              top: "50%", 
              left: "50%", 
              scale: 0,
              x: 0,
              y: 0,
              rotate: 0 
            }}
            animate={{ 
              scale: [0, 1, 0.5, 0],
              x: tx,
              y: ty,
              rotate: Math.random() * 720,
            }}
            transition={{ 
              duration: Math.random() * 1.5 + 1,
              ease: [0.23, 1, 0.32, 1], // Custom cubic-bezier for silky smooth explosion
            }}
            className={`absolute w-3 h-3 rounded-sm ${
              ['bg-yellow-400', 'bg-orange-400', 'bg-red-400', 'bg-blue-400', 'bg-emerald-400', 'bg-pink-400'][Math.floor(Math.random() * 6)]
            }`}
          />
        );
      })}
    </div>
  );
};

export default function App() {
  const [min, setMin] = useState<number>(1);
  const [max, setMax] = useState<number>(100);
  const [result, setResult] = useState<number[] | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [tempResult, setTempResult] = useState<number>(1);
  const [drawCount, setDrawCount] = useState<number>(1);
  const [showSettings, setShowSettings] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showFlash, setShowFlash] = useState(false);
  const [drawnNumbers, setDrawnNumbers] = useState<number[]>([]);
  const [excludeWinners, setExcludeWinners] = useState(true);
  const [drawMode, setDrawMode] = useState<'free' | 'prize'>('free');
  const [completedPrizeIds, setCompletedPrizeIds] = useState<string[]>([]);
  const [lastDrawnPrize, setLastDrawnPrize] = useState<Prize | null>(null);
  
  const [prizes, setPrizes] = useState<Prize[]>([
    { id: '1', level: '一等奖', name: '智能手机', count: 1 },
    { id: '2', level: '二等奖', name: '平板电脑', count: 2 },
    { id: '3', level: '三等奖', name: '蓝牙耳机', count: 5 },
  ]);
  const [selectedPrizeId, setSelectedPrizeId] = useState<string | 'none'>('none');
  const [newPrizeLevel, setNewPrizeLevel] = useState('');
  const [newPrizeName, setNewPrizeName] = useState('');
  const [newPrizeCount, setNewPrizeCount] = useState<number>(1);
  
  const [isShaking, setIsShaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  const rollingInterval = useRef<NodeJS.Timeout | null>(null);
  const bgMusicRef = useRef<HTMLAudioElement | null>(null);
  const winSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Initialize audio
    bgMusicRef.current = new Audio('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3');
    bgMusicRef.current.loop = true;
    bgMusicRef.current.volume = 0.4;

    winSoundRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3');
    winSoundRef.current.volume = 0.6;

    return () => {
      if (bgMusicRef.current) {
        bgMusicRef.current.pause();
        bgMusicRef.current = null;
      }
    };
  }, []);

  const toggleMute = () => {
    if (bgMusicRef.current) {
      if (isMuted) {
        bgMusicRef.current.play().catch(e => console.log("Audio play blocked:", e));
      } else {
        bgMusicRef.current.pause();
      }
    }
    setIsMuted(!isMuted);
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((e) => {
        console.error(`无法进入全屏模式: ${e.message}`);
      });
      setIsFullScreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullScreen(false);
      }
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullScreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleToggleDraw = () => {
    let currentPrize: Prize | undefined;
    let effectiveDrawCount = drawCount;

    if (drawMode === 'prize') {
      // Find the "lowest" prize that hasn't been drawn yet
      // Assuming the list is [1st, 2nd, 3rd], we reverse it to get [3rd, 2nd, 1st]
      const availablePrizes = [...prizes].reverse().filter(p => !completedPrizeIds.includes(p.id));
      if (availablePrizes.length === 0) {
        alert('所有奖品已抽取完毕！');
        return;
      }
      currentPrize = availablePrizes[0];
      effectiveDrawCount = currentPrize.count;
    } else {
      currentPrize = prizes.find(p => p.id === selectedPrizeId);
      effectiveDrawCount = currentPrize ? currentPrize.count : drawCount;
    }

    if (isRolling) {
      if (rollingInterval.current) {
        clearInterval(rollingInterval.current);
        rollingInterval.current = null;
      }

      const available = [];
      if (excludeWinners) {
        for (let i = min; i <= max; i++) {
          if (!drawnNumbers.includes(i)) {
            available.push(i);
          }
        }
      } else {
        for (let i = min; i <= max; i++) {
          available.push(i);
        }
      }

      if (available.length < effectiveDrawCount) {
        alert(`奖池剩余号码不足 ${effectiveDrawCount} 个！`);
        setIsRolling(false);
        return;
      }

      const finalResults: number[] = [];
      const tempAvailable = [...available];
      
      for (let i = 0; i < effectiveDrawCount; i++) {
        const randomIndex = Math.floor(Math.random() * tempAvailable.length);
        const picked = tempAvailable.splice(randomIndex, 1)[0];
        finalResults.push(picked);
      }
      
      setResult(finalResults);
      setLastDrawnPrize(currentPrize || null);
      
      const newHistoryItems: HistoryItem[] = finalResults.map(num => ({
        number: num,
        prize: currentPrize,
        timestamp: Date.now()
      }));
      
      setHistory(prev => [...newHistoryItems, ...prev].slice(0, 30));
      if (excludeWinners) {
        setDrawnNumbers(prev => [...prev, ...finalResults]);
      }

      if (drawMode === 'prize' && currentPrize) {
        setCompletedPrizeIds(prev => [...prev, currentPrize!.id]);
      }

      setIsRolling(false);
      
      // Trigger flash and shake effect
      setShowFlash(true);
      setIsShaking(true);
      if (!isMuted && winSoundRef.current) {
        winSoundRef.current.currentTime = 0;
        winSoundRef.current.play().catch(e => console.log("Win sound blocked:", e));
      }
      setTimeout(() => setShowFlash(false), 300);
      setTimeout(() => setIsShaking(false), 500);
    } else {
      if (min >= max) {
        alert('最小值必须小于最大值');
        return;
      }

      const poolSize = max - min + 1;
      const remainingCount = excludeWinners ? poolSize - drawnNumbers.length : poolSize;
      if (remainingCount < effectiveDrawCount) {
        alert(`奖池剩余号码不足 ${effectiveDrawCount} 个，请重置或修改范围`);
        return;
      }

      setIsRolling(true);
      setResult(null);
      setLastDrawnPrize(null);
      setShowSettings(false);

      // Play music on first interaction if not muted
      if (!isMuted && bgMusicRef.current) {
        bgMusicRef.current.play().catch(e => console.log("Audio play blocked:", e));
      }

      // Slower interval for less frequent rolling
      rollingInterval.current = setInterval(() => {
        const available = [];
        if (excludeWinners) {
          for (let i = min; i <= max; i++) {
            if (!drawnNumbers.includes(i)) {
              available.push(i);
            }
          }
        } else {
          for (let i = min; i <= max; i++) {
            available.push(i);
          }
        }
        
        if (available.length > 0) {
          const randomVal = available[Math.floor(Math.random() * available.length)];
          setTempResult(randomVal);
        }
      }, 80);
    }
  };

  const addPrize = () => {
    if (!newPrizeLevel || !newPrizeName) return;
    const newPrize: Prize = {
      id: Date.now().toString(),
      level: newPrizeLevel,
      name: newPrizeName,
      count: newPrizeCount
    };
    setPrizes([...prizes, newPrize]);
    setNewPrizeLevel('');
    setNewPrizeName('');
    setNewPrizeCount(1);
  };

  const removePrize = (id: string) => {
    setPrizes(prizes.filter(p => p.id !== id));
    if (selectedPrizeId === id) setSelectedPrizeId('none');
  };

  const reset = () => {
    setResult(null);
    setHistory([]);
    setDrawnNumbers([]);
    setCompletedPrizeIds([]);
    setIsRolling(false);
    if (rollingInterval.current) {
      clearInterval(rollingInterval.current);
      rollingInterval.current = null;
    }
  };

  return (
    <motion.div 
      animate={isShaking ? {
        x: [-10, 10, -10, 10, 0],
        y: [-5, 5, -5, 5, 0],
      } : {}}
      transition={{ duration: 0.4 }}
      className={`min-h-screen bg-amber-50 text-amber-900 font-sans selection:bg-orange-200 overflow-hidden relative transition-colors duration-500 ${isFullScreen ? 'bg-amber-100' : ''}`}
    >
      {/* Flash Overlay */}
      <AnimatePresence>
        {showFlash && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-white pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* Sunny Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-yellow-200/50 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-orange-100/50 rounded-full blur-3xl" />
        
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute bg-yellow-400/20 rounded-full"
            style={{
              width: Math.random() * 40 + 10,
              height: Math.random() * 40 + 10,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -100, 0],
              x: [0, 50, 0],
              opacity: [0.2, 0.5, 0.2],
              scale: [1, 1.2, 1],
            }}
            transition={{
              duration: Math.random() * 10 + 10,
              repeat: Infinity,
              ease: "easeInOut",
              delay: Math.random() * 5,
            }}
          />
        ))}
      </div>

      <div className={`relative z-10 ${isFullScreen ? 'max-w-[90vw] px-4 w-full' : 'max-w-5xl px-6'} mx-auto flex flex-col min-h-screen transition-all duration-500 ${isFullScreen ? 'py-20 justify-center' : 'py-12 md:py-20'}`}>
        {/* Controls Bar */}
        <div className="absolute top-6 right-6 flex gap-3 z-50">
          <button
            onClick={toggleMute}
            className={`p-4 backdrop-blur-sm rounded-2xl shadow-lg border transition-all active:scale-95 group flex items-center gap-2 ${
              isMuted 
                ? 'bg-white/60 text-orange-300 border-orange-50' 
                : 'bg-orange-500 text-white border-orange-400'
            }`}
            title={isMuted ? "开启音乐" : "关闭音乐"}
          >
            {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6 animate-pulse" />}
            {!isFullScreen && (
              <span className="text-xs font-black uppercase tracking-widest hidden sm:block">
                {isMuted ? '静音' : '音乐中'}
              </span>
            )}
          </button>

          <button
            onClick={toggleFullScreen}
            className="p-4 bg-white/80 backdrop-blur-sm hover:bg-white text-orange-500 rounded-2xl shadow-lg border border-orange-100 transition-all active:scale-95 group"
            title={isFullScreen ? "退出全屏" : "进入全屏"}
          >
            {isFullScreen ? <Minimize className="w-6 h-6" /> : <Maximize className="w-6 h-6" />}
          </button>
        </div>

        {/* Header */}
        {!isFullScreen && (
          <header className="mb-10 text-center">
            <motion.div 
              initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              className="inline-flex items-center justify-center p-5 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-3xl mb-6 shadow-xl shadow-orange-200/50"
            >
              <Sun className="w-10 h-10 text-white animate-spin-slow" />
            </motion.div>
            <motion.h1 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-5xl font-black tracking-tight text-orange-600 sm:text-6xl"
            >
              幸运大抽奖
            </motion.h1>
                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="mt-3 text-orange-800/60 font-bold tracking-widest text-sm flex items-center justify-center gap-4"
                >
                  <span>范围：{min} — {max}</span>
                  {excludeWinners && (
                    <span className="bg-orange-100 text-orange-600 px-3 py-1 rounded-full text-xs">
                      剩余：{max - min + 1 - drawnNumbers.length}
                    </span>
                  )}
                </motion.p>
          </header>
        )}

        <main className={`flex flex-col gap-8 justify-center ${isFullScreen ? 'flex-1' : ''}`}>
          {/* Mode Switcher */}
          {!isRolling && !isFullScreen && (
            <div className="flex justify-center">
              <div className="bg-orange-100/50 p-1 rounded-2xl flex gap-1 border border-orange-100">
                <button
                  onClick={() => {
                    setDrawMode('free');
                    setSelectedPrizeId('none');
                  }}
                  className={`px-6 py-2 rounded-xl font-black text-sm transition-all ${drawMode === 'free' ? 'bg-orange-500 text-white shadow-lg' : 'text-orange-400 hover:text-orange-600'}`}
                >
                  自由抽奖
                </button>
                <button
                  onClick={() => setDrawMode('prize')}
                  className={`px-6 py-2 rounded-xl font-black text-sm transition-all ${drawMode === 'prize' ? 'bg-orange-500 text-white shadow-lg' : 'text-orange-400 hover:text-orange-600'}`}
                >
                  奖品模式
                </button>
              </div>
            </div>
          )}

          {/* Prize Selector / Auto Prize Info */}
          {!isRolling && !isFullScreen && (
            <div className="flex justify-center mb-4 gap-4">
              {drawMode === 'free' ? (
                <>
                  {drawCount > 1 && (
                    <div className="bg-orange-500 text-white px-4 py-2 rounded-2xl shadow-lg flex items-center gap-2 font-black">
                      <Trophy className="w-4 h-4" />
                      <span>抽取 {drawCount} 人</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="flex items-center gap-4">
                    {[...prizes].reverse().map((prize, idx) => {
                      const isCompleted = completedPrizeIds.includes(prize.id);
                      const isNext = !isCompleted && [...prizes].reverse().filter(p => !completedPrizeIds.includes(p.id))[0]?.id === prize.id;
                      
                      return (
                        <div 
                          key={prize.id}
                          className={`px-4 py-2 rounded-2xl border-2 transition-all flex flex-col items-center ${
                            isCompleted ? 'bg-gray-100 border-gray-200 opacity-40' : 
                            isNext ? 'bg-orange-500 border-orange-600 text-white shadow-lg scale-110' : 
                            'bg-white border-orange-100 text-orange-400'
                          }`}
                        >
                          <span className="text-[10px] font-black uppercase tracking-widest">{prize.level}</span>
                          <span className="text-xs font-bold">{prize.name}</span>
                          {isNext && <span className="text-[8px] mt-1 font-black bg-white/20 px-2 py-0.5 rounded-full">待抽取 {prize.count}人</span>}
                        </div>
                      );
                    })}
                  </div>
                  {completedPrizeIds.length === prizes.length && (
                    <button 
                      onClick={() => setCompletedPrizeIds([])}
                      className="text-xs font-black text-orange-400 hover:text-orange-600 underline underline-offset-4"
                    >
                      重置奖品进度
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Result Display */}
          <section className={`relative flex items-center justify-center bg-white rounded-[3rem] border-4 border-orange-100 shadow-2xl shadow-orange-200/40 overflow-hidden transition-all duration-500 ${isFullScreen ? 'flex-1 w-full max-h-[75vh]' : 'aspect-square sm:aspect-video'}`}>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-yellow-100/50 via-transparent to-transparent" />
            
            <AnimatePresence mode="wait">
              {isRolling ? (
                <motion.div
                  key="rolling"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ 
                    opacity: 1, 
                    scale: 1,
                    y: [0, -5, 5, 0],
                    filter: ['blur(0px)', 'blur(4px)', 'blur(0px)'],
                  }}
                  exit={{ 
                    opacity: 0, 
                    scale: 1.5, 
                    filter: 'blur(15px)',
                    transition: { duration: 0.2 } 
                  }}
                  transition={{ 
                    y: { duration: 0.1, repeat: Infinity },
                    filter: { duration: 0.1, repeat: Infinity },
                    default: { duration: 0.2 }
                  }}
                  className={`${isFullScreen ? 'text-[22rem]' : 'text-9xl'} font-black text-orange-500 tabular-nums tracking-tighter drop-shadow-md`}
                >
                  {tempResult}
                </motion.div>
              ) : result !== null ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, scale: 2, rotate: -15, filter: 'blur(20px)' }}
                  animate={{ opacity: 1, scale: 1, rotate: 0, filter: 'blur(0px)' }}
                  className="text-center relative"
                >
                  {/* Confetti Effect */}
                  <Confetti />

                  {/* Celebration Sparkles */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute -inset-48 pointer-events-none"
                  >
                    {[...Array(24)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="absolute top-1/2 left-1/2"
                        initial={{ scale: 0, x: 0, y: 0 }}
                        animate={{ 
                          scale: [0, 1.5, 0],
                          x: (Math.cos(i * 15 * Math.PI / 180) * (isFullScreen ? 400 : 250)),
                          y: (Math.sin(i * 15 * Math.PI / 180) * (isFullScreen ? 400 : 250)),
                        }}
                        transition={{ 
                          duration: 2, 
                          repeat: Infinity, 
                          delay: i * 0.05,
                          ease: "easeInOut"
                        }}
                      >
                        <Star className={`w-8 h-8 ${i % 2 === 0 ? 'text-yellow-400' : 'text-orange-400'} fill-current`} />
                      </motion.div>
                    ))}
                  </motion.div>

                  <motion.div 
                    initial={{ scale: 4, opacity: 0, filter: 'blur(20px)' }}
                    animate={{ 
                      scale: [4, 0.8, 1.1, 1],
                      opacity: 1,
                      filter: 'blur(0px)',
                      rotate: [-10, 5, -2, 0]
                    }}
                    transition={{ 
                      duration: 0.6,
                      times: [0, 0.4, 0.7, 1],
                      ease: "easeOut"
                    }}
                    className="relative"
                  >
                    <motion.div
                      animate={{ 
                        scale: [1, 1.1, 1],
                        filter: ['drop-shadow(0 0 10px rgba(234,88,12,0.3))', 'drop-shadow(0 0 40px rgba(234,88,12,0.8))', 'drop-shadow(0 0 10px rgba(234,88,12,0.3))']
                      }}
                      transition={{ duration: 1, repeat: Infinity }}
                      className={`relative flex flex-wrap justify-center gap-6 px-10`}
                    >
                      {result.map((num, i) => (
                        <motion.div
                          key={`${num}-${i}`}
                          initial={{ scale: 0, rotate: -20, y: 50 }}
                          animate={{ scale: 1, rotate: 0, y: 0 }}
                          whileHover={{ 
                            scale: 1.05, 
                            y: -10,
                            boxShadow: "0 20px 40px rgba(234, 88, 12, 0.3)",
                            borderColor: "rgba(251, 146, 60, 0.5)"
                          }}
                          transition={{ 
                            delay: i * 0.1, 
                            type: "spring",
                            stiffness: 260,
                            damping: 20
                          }}
                          className={`
                            relative flex items-center justify-center
                            ${isFullScreen ? (result.length > 5 ? 'min-w-[18rem] min-h-[18rem] p-8' : 'min-w-[24rem] min-h-[24rem] p-12') : (result.length > 5 ? 'min-w-[8rem] min-h-[8rem] p-4' : 'min-w-[12rem] min-h-[12rem] p-6')}
                            bg-white/20 backdrop-blur-xl border-2 border-white/30 rounded-[3rem]
                            shadow-[0_8px_32px_0_rgba(234,88,12,0.15)]
                            group cursor-default
                          `}
                        >
                          <motion.div
                            className={`${isFullScreen ? (result.length > 5 ? 'text-[10rem]' : 'text-[16rem]') : (result.length > 5 ? 'text-6xl' : 'text-[8rem]')} leading-none font-black text-transparent bg-clip-text bg-gradient-to-b from-orange-400 via-orange-600 to-orange-800 drop-shadow-2xl group-hover:from-orange-300 group-hover:to-orange-700 transition-all duration-300`}
                          >
                            {num}
                          </motion.div>
                          
                          {/* Inner glow for "medal" feel */}
                          <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-tr from-white/20 to-transparent pointer-events-none" />
                          
                          {/* Subtle outer glow on hover */}
                          <motion.div 
                            className="absolute -inset-1 bg-orange-400/20 rounded-[3.2rem] blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                          />
                        </motion.div>
                      ))}
                    </motion.div>
                    
                    {/* Shimmer effect overlay */}
                    <motion.div
                      animate={{ x: ['-100%', '200%'] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12 pointer-events-none"
                    />
                  </motion.div>
                  
                    {(!isFullScreen || lastDrawnPrize) && (
                      <motion.div 
                        initial={{ opacity: 0, y: 20, scale: 0.5 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ delay: 0.2, type: "spring" }}
                        className="text-orange-500 font-black text-4xl mt-6 flex flex-col items-center justify-center gap-2"
                      >
                        <div className="flex items-center gap-4">
                          <PartyPopper className="w-10 h-10 animate-bounce" />
                          恭喜中奖
                          <PartyPopper className="w-10 h-10 animate-bounce" />
                        </div>
                        {lastDrawnPrize && (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-orange-100 text-orange-600 px-6 py-2 rounded-2xl text-xl mt-2 border-2 border-orange-200"
                          >
                            获得：{lastDrawnPrize.level} — {lastDrawnPrize.name}
                          </motion.div>
                        )}
                      </motion.div>
                    )}
                </motion.div>
              ) : (
                <motion.div 
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.4 }}
                  className="text-orange-300 font-black text-3xl tracking-widest flex flex-col items-center gap-4"
                >
                  <Trophy className="w-16 h-16 mb-2" />
                  准备就绪
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Main Controls */}
          <div className={`flex flex-col gap-5 ${isFullScreen ? 'max-w-2xl mx-auto w-full' : ''}`}>
            <div className="flex gap-4">
              <button
                onClick={handleToggleDraw}
                className={`flex-1 font-black py-8 px-10 rounded-[3rem] shadow-2xl transition-all flex items-center justify-center gap-4 active:scale-90 text-3xl ${
                  isRolling 
                    ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-200' 
                    : 'bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white shadow-orange-200'
                }`}
              >
                {isRolling ? <Square className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current" />}
                {isRolling ? '停止抽奖' : '开始抽奖'}
              </button>
              
              {!isRolling && !isFullScreen && (
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className={`p-8 rounded-[3rem] transition-all active:scale-95 border-4 ${showSettings ? 'bg-orange-600 text-white border-orange-600' : 'bg-white text-orange-500 border-orange-50 hover:bg-orange-50'}`}
                  title="设置"
                >
                  <Settings2 className="w-8 h-8" />
                </button>
              )}
            </div>

            {/* Collapsible Settings */}
            <AnimatePresence>
              {showSettings && (
                <motion.section 
                  initial={{ height: 0, opacity: 0, scale: 0.95 }}
                  animate={{ height: 'auto', opacity: 1, scale: 1 }}
                  exit={{ height: 0, opacity: 0, scale: 0.95 }}
                  className="overflow-hidden"
                >
                  <div className="bg-white rounded-[3rem] p-10 border-4 border-orange-50 shadow-2xl">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-3 text-orange-600">
                        <Settings2 className="w-8 h-8" />
                        <h2 className="text-xl font-black uppercase tracking-widest">参数设置</h2>
                      </div>
                      <button onClick={() => setShowSettings(false)} className="text-orange-300 hover:text-orange-500 transition-colors">
                        <X className="w-8 h-8" />
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <label className="text-sm font-black text-orange-800/40 uppercase tracking-widest ml-1">最小值</label>
                        <div className="relative">
                          <Hash className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-orange-400" />
                          <input
                            type="number"
                            value={min}
                            onChange={(e) => {
                              setMin(parseInt(e.target.value) || 0);
                              setDrawnNumbers([]); // Reset drawn numbers when range changes
                            }}
                            className="w-full pl-14 pr-8 py-5 bg-orange-50 border-2 border-transparent focus:border-orange-200 rounded-3xl outline-none transition-all font-bold text-2xl text-orange-900"
                          />
                        </div>
                      </div>
                      <div className="space-y-4">
                        <label className="text-sm font-black text-orange-800/40 uppercase tracking-widest ml-1">最大值</label>
                        <div className="relative">
                          <Hash className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-orange-400" />
                          <input
                            type="number"
                            value={max}
                            onChange={(e) => {
                              setMax(parseInt(e.target.value) || 0);
                              setDrawnNumbers([]); // Reset drawn numbers when range changes
                            }}
                            className="w-full pl-14 pr-8 py-5 bg-orange-50 border-2 border-transparent focus:border-orange-200 rounded-3xl outline-none transition-all font-bold text-2xl text-orange-900"
                          />
                        </div>
                      </div>
                      <div className="space-y-4 col-span-2">
                        <label className="text-sm font-black text-orange-800/40 uppercase tracking-widest ml-1">
                          {drawMode === 'prize' ? '单次抽取数量 (当前由奖品模式自动决定)' : (selectedPrizeId === 'none' ? '单次抽取数量' : '单次抽取数量 (当前由奖品设置决定)')}
                        </label>
                        <div className="relative">
                          <Trophy className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-orange-400" />
                          <input
                            type="number"
                            min="1"
                            max="50"
                            disabled={drawMode === 'prize' || selectedPrizeId !== 'none'}
                            value={drawMode === 'prize' ? ([...prizes].reverse().find(p => !completedPrizeIds.includes(p.id))?.count || 1) : (selectedPrizeId === 'none' ? drawCount : prizes.find(p => p.id === selectedPrizeId)?.count || 1)}
                            onChange={(e) => setDrawCount(Math.max(1, parseInt(e.target.value) || 1))}
                            className={`w-full pl-14 pr-8 py-5 bg-orange-50 border-2 border-transparent focus:border-orange-200 rounded-3xl outline-none transition-all font-bold text-2xl text-orange-900 ${(drawMode === 'prize' || selectedPrizeId !== 'none') ? 'opacity-50 cursor-not-allowed' : ''}`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Prize Management */}
                    <div className="mt-10 pt-10 border-t border-orange-50">
                      <div className="flex items-center gap-3 text-orange-600 mb-6">
                        <Gift className="w-6 h-6" />
                        <h3 className="text-lg font-black uppercase tracking-widest">奖品管理</h3>
                      </div>
                      
                      <div className="space-y-4 mb-8">
                        {prizes.map(prize => (
                          <div key={prize.id} className="flex items-center justify-between bg-orange-50/50 p-4 rounded-2xl border border-orange-50">
                            <div className="flex items-center gap-4">
                              <span className="bg-orange-500 text-white px-3 py-1 rounded-lg text-xs font-bold">{prize.level}</span>
                              <div className="flex flex-col">
                                <span className="font-bold text-orange-900">{prize.name}</span>
                                <span className="text-[10px] text-orange-400 font-black uppercase tracking-widest">数量: {prize.count}人</span>
                              </div>
                            </div>
                            <button 
                              onClick={() => removePrize(prize.id)}
                              className="p-2 text-orange-300 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <input 
                          placeholder="等级 (如: 一等奖)"
                          value={newPrizeLevel}
                          onChange={(e) => setNewPrizeLevel(e.target.value)}
                          className="px-5 py-3 bg-orange-50 border-2 border-transparent focus:border-orange-200 rounded-2xl outline-none transition-all font-bold text-sm"
                        />
                        <input 
                          placeholder="奖品内容"
                          value={newPrizeName}
                          onChange={(e) => setNewPrizeName(e.target.value)}
                          className="px-5 py-3 bg-orange-50 border-2 border-transparent focus:border-orange-200 rounded-2xl outline-none transition-all font-bold text-sm"
                        />
                        <div className="flex gap-2">
                          <input 
                            type="number"
                            min="1"
                            placeholder="数量"
                            value={newPrizeCount}
                            onChange={(e) => setNewPrizeCount(Math.max(1, parseInt(e.target.value) || 1))}
                            className="w-20 px-4 py-3 bg-orange-50 border-2 border-transparent focus:border-orange-200 rounded-2xl outline-none transition-all font-bold text-sm"
                          />
                          <button 
                            onClick={addPrize}
                            className="flex-1 bg-orange-500 text-white rounded-2xl hover:bg-orange-600 transition-all active:scale-95 flex items-center justify-center"
                          >
                            <Plus className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 flex items-center justify-between bg-orange-50/50 p-6 rounded-3xl border-2 border-orange-50">
                      <div className="flex flex-col">
                        <span className="font-black text-orange-900">排除已中奖号码</span>
                        <span className="text-xs text-orange-800/40 font-bold">开启后中奖号码将不再参与后续抽奖</span>
                      </div>
                      <button 
                        onClick={() => setExcludeWinners(!excludeWinners)}
                        className={`w-16 h-8 rounded-full transition-all relative ${excludeWinners ? 'bg-orange-500' : 'bg-orange-200'}`}
                      >
                        <motion.div 
                          animate={{ x: excludeWinners ? 32 : 4 }}
                          className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-sm"
                        />
                      </button>
                    </div>

                    <button
                      onClick={reset}
                      className="w-full mt-10 py-5 bg-amber-50 hover:bg-red-50 text-amber-400 hover:text-red-400 rounded-3xl transition-all flex items-center justify-center gap-3 font-bold text-lg tracking-widest"
                    >
                      <RotateCcw className="w-5 h-5" />
                      清空记录并重置
                    </button>
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>

          {/* History */}
          {history.length > 0 && !showSettings && !isFullScreen && (
            <motion.section 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-4"
            >
              <div className="flex items-center gap-6 overflow-x-auto pb-6 no-scrollbar">
                <span className="text-sm font-black text-orange-800/30 uppercase tracking-widest whitespace-nowrap">最近记录：</span>
                {history.map((item, i) => (
                  <motion.div
                    key={`${item.timestamp}-${i}`}
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className="px-6 py-3 bg-white border-2 border-orange-50 rounded-2xl text-orange-600 font-bold text-lg shadow-md flex flex-col items-center min-w-[100px]"
                  >
                    <span className="text-2xl font-black">{item.number}</span>
                    {item.prize && (
                      <div className="flex flex-col items-center -mt-1">
                        <span className="text-[10px] font-black text-orange-400 uppercase tracking-tighter">{item.prize.level}</span>
                        <span className="text-[10px] text-orange-800/40 truncate max-w-[80px]">{item.prize.name}</span>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </motion.section>
          )}
        </main>

        {!isFullScreen && (
          <footer className="mt-12 text-center text-orange-800/20 text-sm font-black tracking-[0.4em]">
            公平公正的随机抽奖系统
          </footer>
        )}
      </div>

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 12s linear infinite;
        }
      `}</style>
    </motion.div>
  );
}
