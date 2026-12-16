import { useEffect, useMemo, useState } from 'react';
import { buildLeaderboardData } from '../utils/oracleAnalytics';
import { getParticipantNickname } from '../participantRoster';
import '../oracle.css';

const MEDAL_LABELS = ['🥇', '🥈', '🥉'];
const AWARD_PAGE_SIZE = 12;

const formatAwardRank = (rank) => (
  rank >= 1 && rank <= 3 ? MEDAL_LABELS[rank - 1] : `อันดับ ${rank}`
);

const groupAwardWinnersByRank = (winners) => {
  const groups = new Map();
  winners.forEach((winner) => {
    if (!groups.has(winner.rank)) groups.set(winner.rank, []);
    groups.get(winner.rank).push(winner);
  });
  return Array.from(groups, ([rank, groupedWinners]) => ({ rank, winners: groupedWinners }));
};

export default function LeaderboardView({
  selections,
  archives,
  drawResults,
  gateSettings,
  onBackToMain,
  onOpenOracle,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeAwardId, setActiveAwardId] = useState('');
  const [awardSearchTerm, setAwardSearchTerm] = useState('');
  const [awardPage, setAwardPage] = useState(0);

  const board = useMemo(
    () => buildLeaderboardData(selections, archives, drawResults, gateSettings),
    [selections, archives, drawResults, gateSettings]
  );

  const filteredRankings = useMemo(() => {
    const q = searchTerm.trim().toUpperCase();
    if (!q) return board.rankings;
    return board.rankings.filter(
      (player) =>
        player.emp.id.includes(q) ||
        getParticipantNickname(player.emp.id).toUpperCase().includes(q)
    );
  }, [board.rankings, searchTerm]);

  const rankByCode = useMemo(
    () => new Map(board.rankings.map((player, index) => [player.emp.id, index + 1])),
    [board.rankings]
  );

  const podium = board.rankings.slice(0, 3);
  const numberStyleAwardIds = ['loyal', 'explorer'];
  const numberStyleAwards = board.awards.filter((award) => numberStyleAwardIds.includes(award.id));
  const otherAwards = board.awards.filter((award) => !numberStyleAwardIds.includes(award.id));
  const activeAward = board.awards.find((award) => award.id === activeAwardId) || null;

  const filteredAwardWinners = useMemo(() => {
    if (!activeAward) return [];
    const q = awardSearchTerm.trim().toUpperCase();
    if (!q) return activeAward.winners;
    return activeAward.winners.filter(
      (winner) =>
        winner.code.toUpperCase().includes(q) ||
        getParticipantNickname(winner.code).toUpperCase().includes(q) ||
        winner.metric.toUpperCase().includes(q)
    );
  }, [activeAward, awardSearchTerm]);

  const filteredAwardWinnerGroups = useMemo(
    () => groupAwardWinnersByRank(filteredAwardWinners),
    [filteredAwardWinners]
  );
  const awardPageCount = Math.max(1, Math.ceil(filteredAwardWinnerGroups.length / AWARD_PAGE_SIZE));
  const safeAwardPage = Math.min(awardPage, awardPageCount - 1);
  const visibleAwardWinnerGroups = filteredAwardWinnerGroups.slice(
    safeAwardPage * AWARD_PAGE_SIZE,
    (safeAwardPage + 1) * AWARD_PAGE_SIZE
  );

  const openAward = (awardId) => {
    setAwardSearchTerm('');
    setAwardPage(0);
    setActiveAwardId(awardId);
  };

  const closeAward = () => {
    setActiveAwardId('');
    setAwardSearchTerm('');
    setAwardPage(0);
  };

  const renderAwardCard = (award) => (
    <div
      key={award.id}
      className={`lb-award-card lb-award-card-${award.id} ${numberStyleAwardIds.includes(award.id) ? 'lb-award-card-compare' : ''}`}
    >
      <div className="lb-award-head">
        <span className="lb-award-icon" aria-hidden="true">{award.icon}</span>
        <div className="lb-award-heading-copy">
          <div className="lb-award-title">{award.title}</div>
          <div className="lb-award-sub">{award.subtitle}</div>
        </div>
      </div>

      {award.winners.length > 0 ? (
        <>
          <div className="lb-award-count">
            {award.winners.length.toLocaleString('th-TH')} ผู้ได้รับรางวัล
          </div>
          <div className="lb-award-list">
            {groupAwardWinnersByRank(award.winners.filter((winner) => winner.rank <= 3)).map((group) => (
              <div key={group.rank} className={`lb-award-row lb-award-rank-group lb-award-rank-${group.rank}`}>
                <span className="lb-award-rank lb-award-medal">{formatAwardRank(group.rank)}</span>
                <div className="lb-award-rank-names">
                  {group.winners.map((winner) => (
                    award.id === 'clutch' ? (
                      <div className="lb-award-fastest-person" key={winner.code}>
                        <strong title={winner.code}>
                          {getParticipantNickname(winner.code) || winner.code}
                        </strong>
                        <small>{winner.metric}</small>
                      </div>
                    ) : (
                      <span key={winner.code} title={winner.code}>
                        {getParticipantNickname(winner.code) || winner.code}
                      </span>
                    )
                  ))}
                </div>
              </div>
            ))}
          </div>
          {award.winners.some((winner) => winner.rank > 3) && (
            <button
              type="button"
              className="lb-award-more"
              onClick={() => openAward(award.id)}
            >
              ดูรายชื่อทั้งหมดและอันดับ ({award.winners.length.toLocaleString('th-TH')}) <span aria-hidden="true">→</span>
            </button>
          )}
        </>
      ) : (
        <div className="lb-award-empty">{award.emptyNote}</div>
      )}
    </div>
  );

  useEffect(() => {
    if (!activeAwardId) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setActiveAwardId('');
        setAwardSearchTerm('');
        setAwardPage(0);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeAwardId]);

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
          อันดับและรางวัลจากสถิติการเลือกเลขปี 2026
        </p>

        {!board.hasDrawResults && (
          <div className="lb-notice">
            หมายเหตุ: ยังไม่มีผลรางวัลที่บันทึกไว้ จึงยังไม่นับสถิติเลขตรง เฉียด และสลับหลัก
          </div>
        )}

        {/* Top 3 Podium */}
        {podium.length > 0 && (
          <div className="lb-podium-grid oracle-stagger">
            {podium.map((player, idx) => (
              <div key={player.emp.id} className={`lb-podium-card rank-${idx + 1}`}>
                <div className="lb-podium-medal">{MEDAL_LABELS[idx]}</div>
                <div className="lb-podium-code">{getParticipantNickname(player.emp.id) || player.emp.id}</div>
                <div className="lb-podium-employee-id">รหัส {player.emp.id}</div>
                <div className="lb-podium-score">คะแนนอันดับ {player.luckPoints}</div>
                <div className="lb-podium-stats" aria-label="สถิติการเข้าร่วมและผลรางวัล">
                  <div className="lb-podium-stat">
                    <strong>{player.totalRounds}</strong>
                    <span>เข้าร่วม (งวด)</span>
                  </div>
                  {player.hasDrawResults ? (
                    <>
                      <div className="lb-podium-stat">
                        <strong>{player.exactCount}</strong>
                        <span>ตรงเป๊ะ</span>
                      </div>
                      <div className="lb-podium-stat">
                        <strong>{player.nearCount}</strong>
                        <span>เฉียด</span>
                      </div>
                      <div className="lb-podium-stat">
                        <strong>{player.swappedCount}</strong>
                        <span>สลับหลัก</span>
                      </div>
                      <div className="lb-podium-stat">
                        <strong>{player.oneDigitCount}</strong>
                        <span>ถูก 1 หลัก</span>
                      </div>
                    </>
                  ) : (
                    <div className="lb-podium-stat lb-podium-stat-pending">
                      <strong>—</strong>
                      <span>รอผล Archive ที่ยืนยัน</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Special Awards: show a compact preview and open the full tied-winner register when needed. */}
        <h2 className="lb-section-heading">🏅 รางวัลพิเศษประจำปี 2026</h2>
        <p className="lb-awards-intro">
          ผู้ที่ได้สถิติเท่ากันจะได้รับรางวัลร่วมกัน
        </p>
        <div className="lb-awards-grid oracle-stagger">
          {otherAwards.map((award) => renderAwardCard(award))}
          <section className="lb-award-pair" aria-label="เปรียบเทียบสไตล์การเลือกเลข">
            <div className="lb-award-pair-heading">
              <h3>เปรียบเทียบสไตล์การเลือกเลข</h3>
              <p>สองแนวทางตรงข้ามกัน: เลือกเลขเดิมซ้ำ หรือเปลี่ยนเลขให้หลากหลาย</p>
            </div>
            <div className="lb-award-pair-grid">
              {numberStyleAwards.map((award) => renderAwardCard(award))}
            </div>
          </section>
        </div>

        {/* Full Ranking Table */}
        <div className="lb-table-header">
          <div className="lb-table-heading-copy">
            <h2 className="lb-section-heading" style={{ margin: 0 }}>
              📜 ตารางอันดับรวมทั้งหมด ({filteredRankings.length} คน)
            </h2>
            <section className="lb-score-help" aria-label="เกณฑ์คะแนนอันดับ">
              <strong className="lb-score-help-title">เกณฑ์คะแนนอันดับรวม</strong>
              <div className="lb-score-rule-grid">
                <div><strong>ตรงเป๊ะทั้ง 2 หลัก</strong><span>35 คะแนน / ครั้ง</span></div>
                <div><strong>เลขเฉียด (ห่าง 1)</strong><span>14 คะแนน / ครั้ง</span></div>
                <div><strong>เลขสลับหลัก</strong><span>12 คะแนน / ครั้ง</span></div>
                <div><strong>ถูก 1 หลัก</strong><span>4 คะแนน / ครั้ง</span></div>
                <div><strong>เข้าร่วมเลือกเลข</strong><span>3 คะแนน / งวด</span></div>
                <div><strong>ต่อเนื่องสูงสุด</strong><span>2 คะแนน / งวดที่ต่อเนื่อง</span></div>
              </div>
              <p className="lb-score-help-note">“ถูก 1 หลัก” หมายถึงหลักสิบหรือหลักหน่วยตรงตำแหน่ง 1 หลัก โดยไม่ซ้ำกับตรงเป๊ะ เฉียด หรือสลับหลัก คะแนนรวมใช้จัดอันดับ ไม่ใช่เปอร์เซ็นต์หรือโอกาสถูกรางวัล</p>
            </section>
          </div>
          <input
            type="text"
            className="lb-search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ค้นหาชื่อเล่นหรือรหัสพนักงาน..."
            aria-label="ค้นหาชื่อเล่นหรือรหัสพนักงาน"
          />
        </div>

        <div className="lb-table-scroll">
          <table className="oracle-table">
            <thead>
              <tr>
                <th>อันดับ</th>
                <th>ชื่อเล่น / รหัสพนักงาน</th>
                <th>เข้าร่วม (งวด)</th>
                <th>ตรงเป๊ะ</th>
                <th>เฉียด</th>
                <th>สลับหลัก</th>
                <th>ถูก 1 หลัก</th>
                <th>คะแนนอันดับ</th>
              </tr>
            </thead>
            <tbody>
              {filteredRankings.length > 0 ? filteredRankings.map((player) => {
                const realRank = rankByCode.get(player.emp.id) || 0;
                return (
                  <tr key={player.emp.id}>
                    <td style={{ fontWeight: 700, color: realRank <= 3 ? '#ffd475' : '#d6cef0' }}>
                      {realRank <= 3 ? MEDAL_LABELS[realRank - 1] : `#${realRank}`}
                    </td>
                    <td className="lb-employee-cell">
                      <strong>{getParticipantNickname(player.emp.id) || player.emp.id}</strong>
                      {getParticipantNickname(player.emp.id) && <span>รหัส {player.emp.id}</span>}
                    </td>
                    <td>{player.totalRounds}</td>
                    <td>{player.hasDrawResults ? player.exactCount : '—'}</td>
                    <td>{player.hasDrawResults ? player.nearCount : '—'}</td>
                    <td>{player.hasDrawResults ? player.swappedCount : '—'}</td>
                    <td>{player.hasDrawResults ? player.oneDigitCount : '—'}</td>
                    <td style={{ fontWeight: 700, color: '#ffd475' }}>{player.luckPoints}</td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan="8" className="lb-table-empty">ไม่พบจอมเวทที่ตรงกับคำค้นหา</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {activeAward && (
        <div
          className="lb-award-modal-backdrop"
          role="presentation"
          onClick={closeAward}
        >
          <section
            className="lb-award-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lb-award-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="lb-award-modal-header">
              <div>
                <div className="lb-award-modal-kicker">STONE LOTTERY • AWARD CHRONICLE</div>
                <h2 id="lb-award-dialog-title">
                  <span aria-hidden="true">{activeAward.icon}</span> {activeAward.title}
                </h2>
                <p>{activeAward.subtitle}</p>
                <div className="lb-award-modal-total">
                  ผู้ได้รับรางวัลทั้งหมด {activeAward.winners.length.toLocaleString('th-TH')} คน
                </div>
              </div>
              <button
                type="button"
                className="lb-award-modal-close"
                onClick={closeAward}
                aria-label="ปิดรายชื่อรางวัล"
              >
                ×
              </button>
            </header>

            <div className="lb-award-modal-toolbar">
              <input
                type="search"
                className="lb-search-input"
                value={awardSearchTerm}
                onChange={(event) => {
                  setAwardSearchTerm(event.target.value);
                  setAwardPage(0);
                }}
                placeholder="ค้นหาชื่อเล่นหรือรหัสพนักงาน..."
                aria-label="ค้นหาชื่อเล่นหรือรหัสผู้ได้รับรางวัล"
              />
              <span>พบ {filteredAwardWinners.length.toLocaleString('th-TH')} รายชื่อ</span>
            </div>

            <div className="lb-award-modal-list">
              {visibleAwardWinnerGroups.length > 0 ? visibleAwardWinnerGroups.map((group) => (
                <div className="lb-award-modal-row lb-award-modal-rank-group" key={group.rank}>
                  <span className={`lb-award-modal-rank ${group.rank <= 3 ? "lb-award-medal" : "lb-award-chronicle-rank"}`}>{formatAwardRank(group.rank)}</span>
                  <div className="lb-award-modal-rank-names">
                    {group.winners.map((winner) => (
                      <div className="lb-award-modal-person" key={winner.code}>
                        <strong>{getParticipantNickname(winner.code) || winner.code}</strong>
                        <small>รหัส {winner.code}</small>
                        {activeAward.id === 'clutch' && (
                          <small className="lb-award-fastest-detail">{winner.metric}</small>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )) : (
                <div className="lb-award-empty lb-award-modal-empty">
                  ไม่พบรายชื่อที่ตรงกับคำค้นหา
                </div>
              )}
            </div>

            {filteredAwardWinnerGroups.length > AWARD_PAGE_SIZE && (
              <footer className="lb-award-modal-pagination">
                <button
                  type="button"
                  className="oracle-pill-btn"
                  disabled={safeAwardPage === 0}
                  onClick={() => setAwardPage((page) => Math.max(0, page - 1))}
                >
                  ← ก่อนหน้า
                </button>
                <span>หน้า {safeAwardPage + 1} / {awardPageCount}</span>
                <button
                  type="button"
                  className="oracle-pill-btn"
                  disabled={safeAwardPage >= awardPageCount - 1}
                  onClick={() => setAwardPage((page) => Math.min(awardPageCount - 1, page + 1))}
                >
                  ถัดไป →
                </button>
              </footer>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
