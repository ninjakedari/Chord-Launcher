import { useMemo, useState } from 'react';
import { Chord, formatShortcut } from '../../types/chord';
import {
  QUALITY_CATEGORIES as QualityList,
  ROOT_NOTES,
  RootNote,
} from '../../chords/chordClassifier';
import { ChordCard } from '../ChordCard/ChordCard';
import './ChordList.css';

interface ChordListProps {
  chords: Chord[];
  activeChordId: string | null;
  onPlay: (chord: Chord) => void;
  onStop: (chord: Chord) => void;
  onEdit: (chord: Chord) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onImport: () => void;
  onExport: () => void;
}

type SortOption = 'Name' | 'Root' | 'Recently Used';
type NoteCountOption = 'Any' | '2 notes' | '3 notes' | '4 notes' | '5 notes' | '6+ notes';

const PAGE_SIZE = 24;

export function ChordList({
  chords,
  activeChordId,
  onPlay,
  onStop,
  onEdit,
  onDelete,
  onToggleFavorite,
  onImport,
  onExport,
}: ChordListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoot, setSelectedRoot] = useState<string>('All');
  const [selectedQuality, setSelectedQuality] = useState<string>('All');
  const [selectedNotes, setSelectedNotes] = useState<NoteCountOption>('Any');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortMode, setSortMode] = useState<SortOption>('Name');
  const [currentPage, setCurrentPage] = useState(1);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedRoot !== 'All' ||
    selectedQuality !== 'All' ||
    selectedNotes !== 'Any' ||
    favoritesOnly;

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedRoot('All');
    setSelectedQuality('All');
    setSelectedNotes('Any');
    setFavoritesOnly(false);
    setCurrentPage(1);
  };

  const filteredChords = useMemo(() => {
    return chords.filter((chord) => {
      if (favoritesOnly && !chord.favorite) return false;

      if (selectedRoot !== 'All' && chord.root !== selectedRoot) return false;

      if (selectedQuality !== 'All' && chord.quality !== selectedQuality) return false;

      if (selectedNotes !== 'Any') {
        const count = chord.notes.length;
        if (selectedNotes === '2 notes' && count !== 2) return false;
        if (selectedNotes === '3 notes' && count !== 3) return false;
        if (selectedNotes === '4 notes' && count !== 4) return false;
        if (selectedNotes === '5 notes' && count !== 5) return false;
        if (selectedNotes === '6+ notes' && count < 6) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const shortcutStr = formatShortcut(chord.shortcut).toLowerCase();
        const name = chord.name.toLowerCase();
        const root = chord.root.toLowerCase();
        const quality = chord.quality.toLowerCase();

        const matchesName = name.includes(q);
        const matchesRoot = root.includes(q);
        const matchesQuality = quality.includes(q);
        const matchesShortcut = shortcutStr.includes(q);

        if (!matchesName && !matchesRoot && !matchesQuality && !matchesShortcut) {
          return false;
        }
      }

      return true;
    });
  }, [chords, favoritesOnly, selectedRoot, selectedQuality, selectedNotes, searchQuery]);

  const sortedChords = useMemo(() => {
    const list = [...filteredChords];

    if (sortMode === 'Name') {
      list.sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }),
      );
    } else if (sortMode === 'Root') {
      list.sort((a, b) => {
        const rA = ROOT_NOTES.indexOf(a.root as RootNote);
        const rB = ROOT_NOTES.indexOf(b.root as RootNote);
        if (rA !== rB) return rA - rB;
        return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
      });
    } else if (sortMode === 'Recently Used') {
      list.sort((a, b) => {
        const timeA = a.lastUsedAt ?? 0;
        const timeB = b.lastUsedAt ?? 0;
        if (timeA !== timeB) return timeB - timeA;
        return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
      });
    }

    return list;
  }, [filteredChords, sortMode]);

  const totalPages = Math.max(1, Math.ceil(sortedChords.length / PAGE_SIZE));
  const validPage = Math.min(currentPage, totalPages);

  const paginatedChords = useMemo(() => {
    const start = (validPage - 1) * PAGE_SIZE;
    return sortedChords.slice(start, start + PAGE_SIZE);
  }, [sortedChords, validPage]);

  const updateSearch = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const updateRoot = (val: string) => {
    setSelectedRoot(val);
    setCurrentPage(1);
  };

  const updateQuality = (val: string) => {
    setSelectedQuality(val);
    setCurrentPage(1);
  };

  const updateNotes = (val: NoteCountOption) => {
    setSelectedNotes(val);
    setCurrentPage(1);
  };

  const toggleFavorites = () => {
    setFavoritesOnly((prev) => !prev);
    setCurrentPage(1);
  };

  const updateSort = (val: SortOption) => {
    setSortMode(val);
    setCurrentPage(1);
  };

  return (
    <section className="chord-library">
      <div className="chord-library-header">
        <h2 className="section-title">Saved Chords</h2>
        <div className="backup-actions">
          <button type="button" className="btn secondary tiny" onClick={onImport}>
            Import
          </button>
          <button type="button" className="btn secondary tiny" onClick={onExport}>
            Export
          </button>
        </div>
      </div>

      {chords.length > 0 && (
        <div className="chord-library-toolbar">
          <div className="search-bar-container">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="search-input"
              placeholder="Search chords..."
              value={searchQuery}
              onChange={(e) => updateSearch(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => updateSearch('')}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="filter-controls-row">
            <div className="filter-group">
              <label htmlFor="root-filter">Root:</label>
              <select
                id="root-filter"
                className="filter-select"
                value={selectedRoot}
                onChange={(e) => updateRoot(e.target.value)}
              >
                <option value="All">All</option>
                {ROOT_NOTES.map((note) => (
                  <option key={note} value={note}>
                    {note}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="quality-filter">Quality:</label>
              <select
                id="quality-filter"
                className="filter-select"
                value={selectedQuality}
                onChange={(e) => updateQuality(e.target.value)}
              >
                <option value="All">All</option>
                {QualityList.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="notes-filter">Notes:</label>
              <select
                id="notes-filter"
                className="filter-select"
                value={selectedNotes}
                onChange={(e) => updateNotes(e.target.value as NoteCountOption)}
              >
                <option value="Any">Any</option>
                <option value="2 notes">2 notes</option>
                <option value="3 notes">3 notes</option>
                <option value="4 notes">4 notes</option>
                <option value="5 notes">5 notes</option>
                <option value="6+ notes">6+ notes</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="sort-select">Sort:</label>
              <select
                id="sort-select"
                className="filter-select"
                value={sortMode}
                onChange={(e) => updateSort(e.target.value as SortOption)}
              >
                <option value="Name">Name</option>
                <option value="Root">Root</option>
                <option value="Recently Used">Recently Used</option>
              </select>
            </div>

            <button
              type="button"
              className={`fav-toggle-btn ${favoritesOnly ? 'active' : ''}`}
              onClick={toggleFavorites}
            >
              {favoritesOnly ? '★ Favorites' : '☆ Favorites'}
            </button>

            {hasActiveFilters && (
              <button type="button" className="btn tiny clear-filters-btn" onClick={handleClearFilters}>
                Clear Filters
              </button>
            )}
          </div>

          <div className="chord-count-status">
            {hasActiveFilters
              ? `Showing ${sortedChords.length} of ${chords.length} chords`
              : `${chords.length} chord${chords.length === 1 ? '' : 's'}`}
          </div>
        </div>
      )}

      {chords.length === 0 ? (
        <p className="chord-list-empty">No saved chords yet. Build a chord below and assign a shortcut.</p>
      ) : sortedChords.length === 0 ? (
        <div className="chord-list-no-results">
          <p>No chords match your current filters.</p>
          <button type="button" className="btn secondary" onClick={handleClearFilters}>
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <div className="chord-list-grid">
            {paginatedChords.map((chord) => (
              <ChordCard
                key={chord.id}
                chord={chord}
                isActive={activeChordId === chord.id}
                onPlay={onPlay}
                onStop={onStop}
                onEdit={onEdit}
                onDelete={onDelete}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn tiny"
                disabled={validPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>

              <span className="pagination-pages">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    className={`page-num-btn ${pageNum === validPage ? 'active' : ''}`}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                ))}
              </span>

              <button
                type="button"
                className="btn tiny"
                disabled={validPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
