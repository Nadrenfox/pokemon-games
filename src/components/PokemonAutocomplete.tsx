import { useEffect, useMemo, useRef, useState } from 'react';
import type { Pokemon } from '../types/pokemon';
import { filterPokemonList, formatPokedexId } from '../utils/pokedleLogic';

interface PokemonAutocompleteProps {
  pokemonList: Pokemon[];
  excludedIds?: Set<number>;
  disabled?: boolean;
  placeholder?: string;
  onSelect: (pokemon: Pokemon) => void;
}

export function PokemonAutocomplete({
  pokemonList,
  excludedIds,
  disabled = false,
  placeholder = 'Escribe un nombre o número de Pokédex...',
  onSelect,
}: PokemonAutocompleteProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const suggestions = useMemo(
    () => filterPokemonList(pokemonList, query, excludedIds),
    [pokemonList, query, excludedIds]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [suggestions.length, query]);

  // Mantener visible la opción activa al navegar con las flechas
  useEffect(() => {
    const item = listRef.current?.children[activeIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function handlePick(pokemon: Pokemon) {
    onSelect(pokemon);
    setQuery('');
    setIsOpen(false);
    setActiveIndex(0);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!isOpen && suggestions.length > 0 && (event.key === 'ArrowDown' || event.key === 'Enter')) {
      setIsOpen(true);
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (suggestions.length > 0 ? (prev + 1) % suggestions.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) =>
        suggestions.length > 0 ? (prev - 1 + suggestions.length) % suggestions.length : 0
      );
    } else if (event.key === 'Enter') {
      if (suggestions.length > 0) {
        event.preventDefault();
        handlePick(suggestions[activeIndex] ?? suggestions[0]);
      }
    } else if (event.key === 'Escape') {
      setIsOpen(false);
    }
  }

  return (
    <div className="autocomplete" ref={containerRef}>
      <div className="autocomplete-input-row">
        <input
          type="text"
          className="retro-input"
          value={query}
          disabled={disabled}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete="off"
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
      </div>

      {isOpen && query.trim().length > 0 && (
        <ul className="autocomplete-dropdown" role="listbox" ref={listRef}>
          {suggestions.length === 0 ? (
            <li className="autocomplete-empty">Sin coincidencias disponibles</li>
          ) : (
            suggestions.map((pokemon, index) => (
              <li
                key={pokemon.id}
                role="option"
                aria-selected={index === activeIndex}
                className={`autocomplete-item ${index === activeIndex ? 'is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handlePick(pokemon);
                }}
              >
                <img
                  src={pokemon.sprite}
                  alt={pokemon.name}
                  className="autocomplete-sprite"
                  loading="lazy"
                />
                <span className="autocomplete-id">{formatPokedexId(pokemon.id)}</span>
                <span className="autocomplete-name">{pokemon.name}</span>
                <span className="autocomplete-types">
                  {pokemon.type2 === 'Ninguno'
                    ? pokemon.type1
                    : `${pokemon.type1} / ${pokemon.type2}`}
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
