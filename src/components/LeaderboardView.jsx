import { useMemo, useState } from 'react';
import { buildLeaderboardData } from '../utils/oracleAnalytics';
import '../oracle.css';

const MEDAL_LABELS = ['🥇', '🥈', '🥉'];

export default function LeaderboardView({
  selections,
  archives,
  drawResults,
  onBackToMain,
  onOpenOracle,
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const board = useMemo(
    () => buildLeaderboardData(selections, archives, drawResults),
    [selections, archives, drawResults]
  );

  const filteredRankings = useMemo(() => {
    const q = searchTerm.trim().toUpperCase();
    if (!q) return board.rankings;
    return board.rankings.filter(
      (r) =>
        r.emp.id.includes(q) ||
        r.archetype.thTitle.includes(searchTerm.trim()) ||
        r.signature.num.includes(q)
    );
  }, [board.rankings, searchTerm]);

  const podium = board.rankings.slice(0, 3);

  return (
    <div className="oracle-shell">
      <div className="oracle-top-bar">
        <div className="oracle-brand">
          <div className="oracle-brand-sigil" aria-hidden="true">🏆</div>
          <div>
            <div className="oracle-brand-title">HALL OF FAME 2026</div>
            <div className="oracle-brand-sub">
              ทำเนียบอันดับจอมเวท &amp; รางวัลพิเศษ ({board.totalParticipants} คน • {board.totalRounds} งวด)
            </div>
          </div>
        </div>

        <div className="oracle-top-actions">
          <button type="button" className="oracle-pill-btn" onClick={onOpenOracle}>
            ✨ ตรวจดวงชะตาของฉัน
          </button>
          <button type="button" className="oracle-pill-btn" onClick={onBackToMain}>
            ← กลับลานพิธีหลัก
          </button>
        </div>
      </div>

      <section className="oracle-panel oracle-enter-portal" style={{ maxWidth: '960px' }}>
        <span className="oracle-corner oracle-corner-tl" aria-hidden="true" />
        <span className="oracle-corner oracle-corner-tr" aria-hidden="true" />
        <span className="oracle-corner oracle-corner-bl" aria-hidden="true" />
        <span className="oracle-corner oracle-corner-br" aria-hidden="true" />

        <p className="oracle-eyebrow">Stone Lottery • Hall of Fame 2026</p>
        <h1 className="oracle-title">ทำเนียบอันดับ &amp; รางวัลแห่งปี</h1>
        <p className="oracle-subtitle">
          รวมอันดับคะแนนโชคชะตาและรางวัลพิเศษจากสถิติจริงของจอมเวททุกคนตลอดปี 2026
        </p>

        {!board.hasDrawResults && (
          <div className="lb-notice">
            หมายเหตุ: ขณะนี้ยังไม่ได้เชื่อมผลรางวัลที่ประกาศแล้ว อันดับจึงคำนวณจากความสม่ำเสมอ, Streak และสไตล์การเลือกเลข (เมื่อ Deploy บน Vercel หรือเปิด Admin Dashboard ผลตรง/เฉียดจะแสดงครบอัตโนมัติ)
          </div>
        )}

        {/* Top 3 Podium */}
        {podium.length > 0 && (
          <div className="lb-podium-grid oracle-stagger">
            {podium.map((player, idx) => (
              <div key={player.emp.id} className={`lb-podium-card rank-${idx + 1}`}>
                <div className="lb-podium-medal">{MEDAL_LABELS[idx]}</div>
                <div className="lb-podium-rank">อันดับ #{idx + 1}</div>
                <div className="lb-podium-code">{player.emp.id}</div>
                <div className="lb-podium-archetype">{player.archetype.thTitle}</div>
                <div className="lb-podium-score">{player.luckPoints} คะแนน</div>
                <div className="lb-podium-stats">
                  <span>{player.totalRounds} งวด</span>
                  <span>•</span>
                  <span>Streak {player.maxStreak}</span>
                  {board.hasDrawResults && (
                    <>
                      <span>•</span>
                      <span>ตรง {player.exactCount} / เฉียด {player.nearCount}</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 6 Special Awards */}
        <h2 className="lb-section-heading">🏅 รางวัลพิเศษประจำปี 2026 (จัดอันดับ Top 3)</h2>
        <div className="lb-awards-grid oracle-stagger">
          {board.awards.map((award) => (
            <div key={award.id} className="lb-award-card">
              <div className="lb-award-head">
                <span className="lb-award-icon" aria-hidden="true">{award.icon}</span>
                <div>
                  <div className="lb-award-title">{award.title}</div>
                  <div className="lb-award-sub">{award.subtitle}</div>
                </div>
              </div>

              {award.winners.length > 0 ? (
                <div className="lb-award-list">
                  {award.winners.map((w, i) => (
                    <div key={w.code} className="lb-award-row">
                      <span className="lb-award-rank">
                        {MEDAL_LABELS[i]} {w.code}
                      </span>
                      <span className="lb-award-metric">{w.metric}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="lb-award-empty">{award.emptyNote}</div>
              )}
            </div>
          ))}
        </div>

        {/* Full Ranking Table */}
        <div className="lb-table-header">
          <h2 className="lb-section-heading" style={{ margin: 0 }}>
            📜 ตารางอันดับรวมทั้งหมด ({filteredRankings.length} คน)
          </h2>
          <input
            type="text"
            className="lb-search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ค้นหารหัสพนักงาน หรือฉายา..."
          />
        </div>

        <div className="lb-table-scroll">
          <table className="oracle-table">
            <thead>
              <tr>
                <th>อันดับ</th>
                <th>รหัสพนักงาน</th>
                <th>สายไพ่ทาโร่</th>
                <th>งวด</th>
                <th>Streak</th>
                <th>ตรง / เฉียด / สลับ</th>
                <th>เลขเด่น</th>
                <th>คะแนนรวม</th>
              </tr>
            </thead>
            <tbody>
              {filteredRankings.map((player) => {
                const realRank = board.rankings.findIndex((r) => r.emp.id === player.emp.id) + 1;
                return (
                  <tr key={player.emp.id}>
                    <td style={{ fontWeight: 700, color: realRank <= 3 ? '#ffd475' : '#d6cef0' }}>
                      {realRank <= 3 ? MEDAL_LABELS[realRank - 1] : `#${realRank}`}
                    </td>
                    <td style={{ fontWeight: 600, color: '#fff6d6' }}>{player.emp.id}</td>
                    <td>{player.archetype.thTitle}</td>
                    <td>{player.totalRounds}</td>
                    <td>{player.maxStreak}</td>
                    <td>
                      {board.hasDrawResults ? (
                        <span>
                          <strong style={{ color: '#99ecff' }}>{player.exactCount}</strong> /{' '}
                          <strong style={{ color: '#ffd475' }}>{player.nearCount}</strong> /{' '}
                          {player.swappedCount}
                        </span>
                      ) : (
                        <span style={{ color: '#b9aee0' }}>—</span>
                      )}
                    </td>
                    <td className="oracle-num-cell">
                      {player.hasRepeats ? `${player.signature.num} (${player.signature.count}x)` : player.latestPick}
                    </td>
                    <td style={{ fontWeight: 700, color: '#ffd475' }}>{player.luckPoints}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
