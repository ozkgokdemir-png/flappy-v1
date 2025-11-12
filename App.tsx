import React, { useState, useEffect, useCallback, useRef } from 'react';
import { gameService, GameState, PlayerState, HELICOPTER_WIDTH, HELICOPTER_HEIGHT } from './services/gameService';

// Game Constants
const GAME_WIDTH = 500;
const GAME_HEIGHT = 700;
const BUILDING_WIDTH = 80;
const GROUND_HEIGHT = 30;

// Type Definitions
type ScoreAnimation = {
  id: number;
  points: number;
  x: number;
  y: number;
};

type ExplosionState = {
  id: number;
  x: number;
  y: number;
};

type SmokeParticle = {
    id: number;
    x: number;
    y: number;
};

// Components
const Helicopter: React.FC<{ top: number; color: string; isRemote: boolean }> = ({ top, color, isRemote }) => (
    <div
        className="absolute"
        style={{
            top: `${top}px`,
            left: `${GAME_WIDTH / 4}px`,
            width: `${HELICOPTER_WIDTH}px`,
            height: `${HELICOPTER_HEIGHT}px`,
            transition: 'top 30ms linear',
            zIndex: 10,
            filter: isRemote ? 'blur(3px)' : 'none',
            opacity: isRemote ? 0.6 : 1,
        }}
    >
        {/* Rotor */}
        <div className="absolute w-full flex justify-center" style={{ top: '-10px' }}>
            <div className="w-1 h-3 bg-gray-600"></div>
        </div>
        <div className="absolute w-full flex justify-center" style={{ top: '-14px' }}>
            <div className="absolute animate-spin-fast bg-gray-700" style={{ width: '80px', height: '4px', borderRadius: '2px' }}></div>
        </div>

        {/* Body */}
        <div
            className="absolute w-full h-full rounded-lg"
            style={{ backgroundColor: color, border: '2px solid black' }}
        >
            {/* Cockpit */}
            <div className="absolute bg-blue-200 opacity-80 rounded-tr-lg rounded-br-sm" style={{ top: '3px', right: '0px', width: '20px', height: '18px', borderLeft: '2px solid black', borderTop: '2px solid black' }}></div>
        </div>

        {/* Tail */}
        <div className="absolute bg-gray-600" style={{ top: '8px', left: '-25px', width: '25px', height: '4px', border: '1px solid black' }}></div>
         <div className="absolute bg-gray-500" style={{ top: '4px', left: '-25px', width: '4px', height: '12px', border: '1px solid black' }}></div>
    </div>
);

const Building: React.FC<{ x: number; topHeight: number; color: string }> = ({ x, topHeight, color }) => {
    const renderWindows = (height: number) => {
        const windowSize = 10;
        const windowMargin = 5;
        const numCols = Math.floor((BUILDING_WIDTH - 2 * windowMargin - 4) / (windowSize + windowMargin));
        const numRows = Math.floor((height - 2 * windowMargin) / (windowSize + windowMargin));

        if (numCols <= 0 || numRows <= 0) return null;

        // Simple pseudo-random function to create a stable pattern for each building
        const pseudoRandom = (seed: number) => {
            const x = Math.sin(seed) * 10000;
            return x - Math.floor(x);
        };
        
        // Use building's stable properties (topHeight, color) as a seed
        const buildingSeed = topHeight + (color.charCodeAt(1) || 0);

        return Array.from({ length: numRows }).map((_, rowIndex) => (
            <div key={rowIndex} className="flex justify-center" style={{ marginBottom: `${windowMargin}px` }}>
                {Array.from({ length: numCols }).map((_, colIndex) => {
                    const windowSeed = buildingSeed + rowIndex * numCols + colIndex;
                    const isLit = pseudoRandom(windowSeed) > 0.3;
                    const hasPerson = isLit && pseudoRandom(windowSeed + 100) < 0.15; // Also make people stable

                    return (
                        <div
                            key={colIndex}
                            className="bg-orange-100 relative overflow-hidden"
                            style={{
                                width: `${windowSize}px`,
                                height: `${windowSize}px`,
                                margin: `0 ${windowMargin / 2}px`,
                                opacity: isLit ? 1 : 0.2,
                                boxShadow: 'inset 2px 2px 3px rgba(0,0,0,0.4)',
                            }}
                        >
                            {hasPerson && (
                                <div
                                    className="absolute"
                                    style={{
                                        bottom: 0,
                                        left: '50%',
                                        transform: 'translateX(-50%)',
                                        width: '7px',
                                        height: '8px',
                                        backgroundColor: '#2b201a', // Dark silhouette color
                                        borderRadius: '4px 4px 0 0', // Head and shoulders shape
                                    }}
                                />
                            )}
                        </div>
                    );
                })}
            </div>
        ));
    };

    const RooftopFeature = ({ position }: { position: 'top' | 'bottom' }) => {
        const featureType = Math.floor(x) % 3; // Use x to seed the random feature
        const style: React.CSSProperties = {
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            border: '1px solid black',
        };

        if (position === 'bottom') {
            style.top = 0;
        } else {
            style.bottom = 0;
        }

        switch (featureType) {
            case 0: // Antenna
                return <div style={{ ...style, width: '4px', height: '20px', backgroundColor: '#6b7280' }} />;
            case 1: // Vent block
                return <div style={{ ...style, width: '25px', height: '10px', backgroundColor: '#4b5563' }} />;
            default: // Nothing
                return null;
        }
    };

    const { gapY } = { gapY: topHeight };
    const BUILDING_GAP = 200;
    const gradient = `linear-gradient(to right, ${color}, color-mix(in srgb, ${color} 70%, black))`;

    return (
        <>
            <div
                className="absolute border-2 border-black flex flex-col justify-end"
                style={{
                    left: `${x}px`, top: '0px', width: `${BUILDING_WIDTH}px`, height: `${gapY}px`, padding: '10px 4px', zIndex: 5, background: gradient
                }}
            >
                {renderWindows(gapY - 20)}
                <RooftopFeature position="top" />
            </div>
            <div
                className="absolute border-2 border-black flex flex-col pt-2"
                style={{
                    left: `${x}px`, top: `${gapY + BUILDING_GAP}px`, width: `${BUILDING_WIDTH}px`, height: `${GAME_HEIGHT - gapY - BUILDING_GAP}px`, padding: '10px 4px', zIndex: 5, background: gradient
                }}
            >
                <RooftopFeature position="bottom" />
                {renderWindows(GAME_HEIGHT - gapY - BUILDING_GAP - 20)}
            </div>
        </>
    );
};

const Explosion: React.FC<{ top: number; left: number }> = ({ top, left }) => {
    const smokeParticles = Array.from({ length: 7 });
    return (
        <div className="absolute" style={{ top: `${top}px`, left: `${left}px`, transform: 'translate(-50%, -50%)', zIndex: 25 }}>
             {/* Fireball */}
            <div
                className="absolute rounded-full animate-flash-burst"
                style={{
                    width: '60px',
                    height: '60px',
                    background: `radial-gradient(circle, #FFFFFF, #FFD700, #FF4500, transparent)`,
                    transform: 'translate(-50%, -50%)',
                }}
            />
            {/* Smoke */}
            {smokeParticles.map((_, i) => (
                <div
                    key={i}
                    className="absolute rounded-full bg-gray-500 animate-smoke-drift"
                    style={{
                        width: `${Math.random() * 20 + 15}px`,
                        height: `${Math.random() * 20 + 15}px`,
                        top: `${Math.random() * 40 - 20}px`,
                        left: `${Math.random() * 40 - 20}px`,
                        animationDelay: `${0.1 + i * 0.05}s`,
                        // @ts-ignore
                        ['--tx']: `${Math.random() * 40 - 20}px`,
                    }}
                />
            ))}
        </div>
    );
};


const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(gameService.getState());
  const [localPlayerId, setLocalPlayerId] = useState<string | null>(null);
  const [isStarted, setIsStarted] = useState(false);
  const [scoreAnimations, setScoreAnimations] = useState<ScoreAnimation[]>([]);
  const [explosions, setExplosions] = useState<ExplosionState[]>([]);
  const [smokeParticles, setSmokeParticles] = useState<SmokeParticle[]>([]);
  const prevPlayersStateRef = useRef<GameState['players']>({});
  const lastSmokeEmitTimeRef = useRef(0);
  
  const localPlayer = localPlayerId ? gameState.players[localPlayerId] : null;

  useEffect(() => {
    const handleStateUpdate = (newState: GameState) => {
      setGameState(newState);
      
      if (localPlayerId && newState.players[localPlayerId]) {
        const oldPlayer = gameState.players[localPlayerId];
        const newPlayer = newState.players[localPlayerId];
        if (newPlayer.score > (oldPlayer?.score || 0)) {
            const pointsAdded = newPlayer.score - (oldPlayer?.score || 0);
            const newAnimation = { id: Date.now() + Math.random(), points: pointsAdded, x: GAME_WIDTH / 4 + HELICOPTER_WIDTH, y: newPlayer.position };
            setScoreAnimations(anims => [...anims, newAnimation]);
            setTimeout(() => {
                setScoreAnimations(anims => anims.filter(a => a.id !== newAnimation.id));
            }, 1000);
        }
      }
    };
    
    gameService.subscribe(handleStateUpdate);
    return () => gameService.unsubscribe(handleStateUpdate);
  }, [localPlayerId, gameState.players]);
  
  useEffect(() => {
    const prevPlayers = prevPlayersStateRef.current;
    const currentPlayers = gameState.players;

    Object.keys(currentPlayers).forEach(id => {
        const currentPlayer = currentPlayers[id];
        const prevPlayer = prevPlayers[id];

        if (currentPlayer.isGameOver && !prevPlayer?.isGameOver) {
            const newExplosion: ExplosionState = {
                id: Date.now() + Math.random(),
                x: GAME_WIDTH / 4 + HELICOPTER_WIDTH / 2,
                y: currentPlayer.position + HELICOPTER_HEIGHT / 2,
            };
            setExplosions(currentExplosions => [...currentExplosions, newExplosion]);

            setTimeout(() => {
                setExplosions(anims => anims.filter(a => a.id !== newExplosion.id));
            }, 800); // Increased timeout for smoke to clear
        }
    });

    prevPlayersStateRef.current = currentPlayers;
  }, [gameState.players]);

  // Smoke trail effect
  useEffect(() => {
    if (localPlayer && !localPlayer.isGameOver) {
        const now = Date.now();
        if (now - lastSmokeEmitTimeRef.current > 100) { // Emit every 100ms
            const newSmokeParticle: SmokeParticle = {
                id: now + Math.random(),
                x: GAME_WIDTH / 4 - 15, // From the tail of the helicopter
                y: localPlayer.position + (HELICOPTER_HEIGHT / 2) - 5, // Center of the tail
            };

            setSmokeParticles(prev => [...prev, newSmokeParticle]);
            lastSmokeEmitTimeRef.current = now;

            setTimeout(() => {
                setSmokeParticles(prev => prev.filter(p => p.id !== newSmokeParticle.id));
            }, 1000); // Corresponds to animation duration
        }
    }
  }, [localPlayer?.position, localPlayer?.isGameOver]);

  const handleGameStart = useCallback(() => {
    if (!isStarted) {
      const id = gameService.connect();
      setLocalPlayerId(id);
      setIsStarted(true);
      gameService.jump(id);
    }
  }, [isStarted]);
  
  const handleJump = useCallback(() => {
      if (isStarted && localPlayerId && !localPlayer?.isGameOver) {
        gameService.jump(localPlayerId);
      }
  }, [isStarted, localPlayerId, localPlayer]);

  const restartGame = useCallback(() => {
      gameService.reset();
      const id = gameService.connect();
      setLocalPlayerId(id);
  }, []);

  return (
    <main className="h-screen w-screen flex items-center justify-center bg-gray-800 p-4 font-mono select-none">
      <div
        className="relative overflow-hidden bg-sky-400 border-4 border-black rounded-lg"
        style={{ width: `${GAME_WIDTH}px`, height: `${GAME_HEIGHT}px` }}
        onClick={isStarted ? handleJump : handleGameStart}
      >
        {!isStarted && (
           <div className="absolute inset-0 flex flex-col items-center justify-center z-30 text-white text-center p-4">
                <h1 className="text-5xl font-bold mb-4" style={{ textShadow: '2px 2px 4px #000000' }}>Heli Hopper Online</h1>
                <p className="mt-6 text-xl animate-pulse" style={{ textShadow: '1px 1px 2px #000000' }}>Tap to Join</p>
           </div>
        )}

        {isStarted && (
            <>
                {localPlayer && !localPlayer.isGameOver && (
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 text-4xl font-bold text-white z-20 p-2 rounded bg-black/20" style={{ textShadow: '2px 2px 4px #000000' }}>
                        Skor: {localPlayer.score}
                    </div>
                )}

                {smokeParticles.map(particle => (
                    <div
                        key={particle.id}
                        className="absolute rounded-full bg-gray-400/80 animate-smoke-trail"
                        style={{
                            width: '10px',
                            height: '10px',
                            left: `${particle.x}px`,
                            top: `${particle.y}px`,
                            zIndex: 9,
                        }}
                    />
                ))}

                {scoreAnimations.map(anim => (
                  <div key={anim.id} className="absolute text-2xl font-bold text-yellow-300 animate-fade-out-up z-20" style={{ left: `${anim.x}px`, top: `${anim.y}px`, textShadow: '2px 2px 2px #000000' }}>
                    +{anim.points}
                  </div>
                ))}
                
                {Object.values(gameState.players).map((player: PlayerState) => (
                    !player.isGameOver && <Helicopter key={player.id} top={player.position} color={player.color} isRemote={player.id !== localPlayerId} />
                ))}

                {explosions.map(exp => (
                    <Explosion key={exp.id} top={exp.y} left={exp.x} />
                ))}

                {gameState.buildings.map((building, index) => (
                    <Building key={index} x={building.x} topHeight={building.gapY} color={building.color} />
                ))}
            </>
        )}
        
        {localPlayer?.isGameOver && (
          <div className="absolute top-24 left-0 right-0 flex justify-center z-30 animate-fade-in">
              <div className="w-auto flex flex-col items-center bg-black/70 px-10 py-6 rounded-lg text-center shadow-lg border-2 border-white/50">
                  <h2 className="text-4xl font-bold text-white mb-2" style={{ textShadow: '2px 2px 2px #000' }}>Uçuş Sona Erdi</h2>
                  <p className="text-2xl mb-4 text-white">Skor: {localPlayer.score}</p>
                  <button
                      onClick={(e) => { e.stopPropagation(); restartGame(); }}
                      className="px-6 py-2 bg-blue-500 text-white font-bold rounded hover:bg-blue-600 transition-colors border-2 border-black text-xl"
                  >
                      Tekrar Oyna
                  </button>
              </div>
          </div>
        )}

        {/* Ground */}
        <div 
          className="absolute bottom-0 left-0 w-full bg-gray-600 border-t-4 border-black flex items-center"
          style={{ height: `${GROUND_HEIGHT}px`, zIndex: 15 }}
        >
            <div className="w-full border-t-4 border-dashed border-yellow-400 opacity-80"></div>
        </div>
      </div>
    </main>
  );
};

export default App;