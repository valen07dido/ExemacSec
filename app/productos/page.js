'use client';

import { categories as collections } from '@/lib/collections';
import DirectoryNav from '@/components/DirectoryNav';
import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import ProductCard from '@/components/ProductCard';
import { Search, SlidersHorizontal, Loader2, ArrowLeft, ArrowRight, X } from 'lucide-react';
import styles from './page.module.css';

function getCatalogFilters(params) {
  return {
    searchVal: params.get('search') || '',
    selectedFamily: params.get('family') || '',
    selectedBrand: params.get('brand') || '',
    selectedCategory: params.get('category') || '',
    currentPage: Math.max(1, Number.parseInt(params.get('page'), 10) || 1),
  };
}

function CatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // States
  const [products, setProducts] = useState([]);
  const [families, setFamilies] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalProducts, setTotalProducts] = useState(0);
  
  const [filters, setFilters] = useState(() => getCatalogFilters(searchParams));
  const [previousQuery, setPreviousQuery] = useState(searchParams.toString());
  const [totalPages, setTotalPages] = useState(1);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const query = searchParams.toString();
  if (previousQuery !== query) {
    setPreviousQuery(query);
    setFilters(getCatalogFilters(searchParams));
  }

  const { searchVal, selectedFamily, selectedBrand, selectedCategory, currentPage } = filters;
  const activePage = Math.min(currentPage, Math.max(totalPages, 1));

  // Fetch filter options (families and brands) once
  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const [famRes, brandRes] = await Promise.all([
          fetch('/api/families'),
          fetch('/api/brands')
        ]);
        const famData = await famRes.json();
        const brandData = await brandRes.json();
        
        if (famData.categories) setCategories(famData.categories);
        if (famData.families) setFamilies(famData.families);
        if (brandData.brands) setBrands(brandData.brands);
      } catch (err) {
        console.error('Error fetching filter options:', err);
      }
    };
    fetchFilters();
  }, []);

  // Fetch products when search, filters, or page changes
  useEffect(() => {
    const controller = new AbortController();
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (searchVal) params.append('search', searchVal);
        if (selectedFamily) params.append('family', selectedFamily);
        if (selectedBrand) params.append('brand', selectedBrand);
        if (selectedCategory) params.append('category', selectedCategory);
        params.append('page', currentPage.toString());
        params.append('limit', '12');
        params.append('sort', 'photos');

        const res = await fetch(`/api/products?${params.toString()}`, { signal: controller.signal });
        const data = await res.json();

        if (!controller.signal.aborted && data.products) {
          setProducts(data.products);
          setTotalProducts(data.pagination.total);
          setTotalPages(data.pagination.totalPages);
        }
      } catch (err) {
        if (!controller.signal.aborted) console.error('Error fetching products:', err);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    // Debounce product fetching slightly for search value to prevent spamming queries
    const delayDebounce = setTimeout(() => {
      fetchProducts();
    }, 200);

    return () => {
      clearTimeout(delayDebounce);
      controller.abort();
    };
  }, [searchVal, selectedFamily, selectedBrand, selectedCategory, currentPage]);

  // Update URL parameters
  const updateUrl = (newSearch, newFamily, newBrand, newPage, newCategory = selectedCategory) => {
    const params = new URLSearchParams();
    if (newSearch) params.append('search', newSearch);
    if (newFamily) params.append('family', newFamily);
    if (newBrand) params.append('brand', newBrand);
    if (newCategory) params.append('category', newCategory);
    if (newPage > 1) params.append('page', newPage.toString());

    router.push(`/productos?${params.toString()}`, { scroll: false });
  };

  const updateSearch = (val) => {
    setFilters({ ...filters, searchVal: val, currentPage: 1 });
    updateUrl(val, selectedFamily, selectedBrand, 1);
  };

  const handleFamilySelect = (family) => {
    const val = selectedFamily === family ? '' : family; // toggle filter
    setFilters({ ...filters, selectedFamily: val, currentPage: 1 });
    updateUrl(searchVal, val, selectedBrand, 1);
    setShowMobileFilters(false);
  };

  const handleBrandSelect = (brand) => {
    const val = selectedBrand === brand ? '' : brand; // toggle filter
    setFilters({ ...filters, selectedBrand: val, currentPage: 1 });
    updateUrl(searchVal, selectedFamily, val, 1);
    setShowMobileFilters(false);
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setFilters({ ...filters, currentPage: page });
      updateUrl(searchVal, selectedFamily, selectedBrand, page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const clearAllFilters = () => {
    setFilters({ searchVal: '', selectedFamily: '', selectedBrand: '', selectedCategory: '', currentPage: 1 });
    updateUrl('', '', '', 1, '');
    setShowMobileFilters(false);
  };

  return (
    <>
      <Navbar />

      <main className={styles.catalog + " container"}>
        {/* Title */}
        <div className={styles.headerArea}>
          <Image className={styles.headerImage} src="/soldadura-industrial.webp" alt=""
            fill preload sizes="(max-width: 700px) 160vw, (max-width: 1320px) 100vw, 1224px" />
          <div className={styles.intro}>
            <h1 className={styles.title}>Catálogo de<br />productos</h1>
            <p className={styles.subtitle}>Encontrá el equipamiento que necesitás para tu próximo pedido.</p>
          </div>
        </div>

        <DirectoryNav />
        <div className={styles.layout}>
          {/* Filters Sidebar (Desktop) */}
          <aside className={styles.sidebar}>
            <div className={styles.sidebarSticky}>
              <div className={styles.filterSectionHeader}>
                <h3>Filtros</h3>
                {(selectedFamily || selectedBrand || selectedCategory || searchVal) && (
                  <button onClick={clearAllFilters} className={styles.clearBtn}>
                    Limpiar
                  </button>
                )}
              </div>

              {/* Families Filter */}
              <div className={styles.filterGroup}>
                <h4>Familia</h4>
                <div className={styles.filterList}>
                  {families.map((family) => (
                    <button
                      key={family}
                      onClick={() => handleFamilySelect(family)}
                      className={`${styles.filterItem} ${selectedFamily === family ? styles.filterItemActive : ''}`}
                    >
                      {family}
                    </button>
                  ))}
                </div>
              </div>

              {/* Brands Filter */}
              <div className={styles.filterGroup}>
                <h4>Marcas</h4>
                <div className={styles.filterList}>
                  {brands.map((brand) => (
                    <button
                      key={brand}
                      onClick={() => handleBrandSelect(brand)}
                      className={`${styles.filterItem} ${selectedBrand === brand ? styles.filterItemActive : ''}`}
                    >
                      {brand}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Catalog Content Area */}
          <div className={styles.content}>
            <div className={styles.toolbar}>
              <div className={styles.searchBarWrapper}>
                <Search className={styles.searchIcon} size={20} />
                <input
                  type="text"
                  value={searchVal}
                  onChange={(event) => updateSearch(event.target.value)}
                  aria-label="Buscar por nombre, marca o código"
                  placeholder="Buscar productos"
                  className={styles.searchInput}
                />
                {searchVal && (
                  <button
                    onClick={() => updateSearch('')}
                    aria-label="Borrar búsqueda"
                    className={styles.searchClearBtn}
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
              <button
                className={styles.mobileFilterBtn}
                onClick={() => setShowMobileFilters(true)}
                aria-expanded={showMobileFilters}
              >
                <SlidersHorizontal size={18} aria-hidden="true" />
                <span>Filtros</span>
              </button>
            </div>
            {collections.length > 0 && (
              <label className={styles.categorySelect}>
                Categoría
                <select value={selectedCategory} onChange={event => {
                  const value = event.target.value;
                  setFilters({ ...filters, selectedCategory: value, currentPage: 1 });
                  updateUrl(searchVal, selectedFamily, selectedBrand, 1, value);
                }}>
                  <option value="">Todas las categorías</option>
                  <optgroup label="Categorías de equipamiento">
                    {collections.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
                  </optgroup>
                  <optgroup label="Rubros del sistema">
                    {categories.map(category => <option key={category}>{category}</option>)}
                  </optgroup>
                </select>
              </label>
            )}
            <p className={styles.results} aria-live="polite">
              {!loading && (totalProducts + (totalProducts === 1 ? ' producto' : ' productos'))}
            </p>

            {/* Selected Badges */}
            {(selectedFamily || selectedBrand) && (
              <div className={styles.badgeRow}>
                {selectedFamily && (
                  <span className={styles.filterBadge}>
                    Familia: {selectedFamily}
                    <button onClick={() => handleFamilySelect(selectedFamily)}><X size={12} /></button>
                  </span>
                )}
                {selectedBrand && (
                  <span className={styles.filterBadge}>
                    Marca: {selectedBrand}
                    <button onClick={() => handleBrandSelect(selectedBrand)}><X size={12} /></button>
                  </span>
                )}
              </div>
            )}

            {/* Products Grid */}
            {loading ? (
              <div className={styles.loadingWrapper}>
                <Loader2 className={styles.spinner} size={48} />
                <p>Cargando productos...</p>
              </div>
            ) : products.length > 0 ? (
              <>
                <div className={styles.grid}>
                  {products.map((product) => (
                    <ProductCard key={JSON.stringify([product.id, product.defaultVariantCode])} product={product} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <nav className={styles.pagination} aria-label="Páginas del catálogo">
                    <button
                      onClick={() => handlePageChange(activePage - 1)}
                      disabled={activePage === 1}
                      className={styles.pageBtn}
                    >
                      <ArrowLeft size={18} />
                      <span>Anterior</span>
                    </button>

                    <div className={styles.pagesList}>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                        // Display logic for pagination (show current, neighbors, and ends if large)
                        if (
                          p === 1 || 
                          p === totalPages || 
                          (p >= activePage - 1 && p <= activePage + 1)
                        ) {
                          return (
                            <button
                              key={p}
                              onClick={() => handlePageChange(p)}
                              aria-current={activePage === p ? 'page' : undefined}
                              className={`${styles.pageNum} ${activePage === p ? styles.pageNumActive : ''}`}
                            >
                              {p}
                            </button>
                          );
                        } else if (p === 2 || p === totalPages - 1) {
                          return <span key={p} className={styles.pageEllipsis}>...</span>;
                        }
                        return null;
                      })}
                    </div>

                    <button
                      onClick={() => handlePageChange(activePage + 1)}
                      disabled={activePage === totalPages}
                      className={styles.pageBtn}
                    >
                      <span>Siguiente</span>
                      <ArrowRight size={18} />
                    </button>
                  </nav>
                )}
              </>
            ) : (
              <div className={styles.emptyWrapper}>
                <h3>No se encontraron productos</h3>
                <p>Intentá cambiando los filtros o la búsqueda.</p>
                <button onClick={clearAllFilters} className="btn-primary" style={{ marginTop: '16px' }}>
                  Limpiar Búsqueda y Filtros
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Filters Drawer */}
      {showMobileFilters && (
        <div className={styles.drawerOverlay} onClick={() => setShowMobileFilters(false)}>
          <div className={styles.drawer} role="dialog" aria-modal="true" aria-label="Filtros" onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerHeader}>
              <h3>Filtros</h3>
              <button className={styles.drawerCloseBtn} aria-label="Cerrar filtros" onClick={() => setShowMobileFilters(false)}>
                <X size={24} />
              </button>
            </div>
            
            <div className={styles.drawerContent}>
              {/* Mobile Families */}
              <div className={styles.filterGroup}>
                <h4>Familia</h4>
                <div className={styles.filterList}>
                  {families.map((family) => (
                    <button
                      key={family}
                      onClick={() => handleFamilySelect(family)}
                      className={`${styles.filterItem} ${selectedFamily === family ? styles.filterItemActive : ''}`}
                    >
                      {family}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Brands */}
              <div className={styles.filterGroup}>
                <h4>Marcas</h4>
                <div className={styles.filterList}>
                  {brands.map((brand) => (
                    <button
                      key={brand}
                      onClick={() => handleBrandSelect(brand)}
                      className={`${styles.filterItem} ${selectedBrand === brand ? styles.filterItemActive : ''}`}
                    >
                      {brand}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className={styles.drawerFooter}>
              <button className="btn-primary" style={{ width: '100%' }} onClick={() => setShowMobileFilters(false)}>
                Aplicar Filtros ({totalProducts})
              </button>
              {(selectedFamily || selectedBrand || selectedCategory || searchVal) && (
                <button className="btn-secondary" style={{ width: '100%', marginTop: '10px' }} onClick={clearAllFilters}>
                  Limpiar Todos
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function Catalog() {
  return (
    <Suspense fallback={
      <div className={styles.loadingWrapper}>
        <Loader2 className="spinner" size={48} style={{ animation: 'spin 1s linear infinite' }} />
      </div>
    }>
      <CatalogContent />
    </Suspense>
  );
}
