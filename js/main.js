// WhyDRS Landing Page JavaScript

// DOM Elements
const menuToggle = document.getElementById('menu-toggle');
const mainNav = document.querySelector('nav');
const currentYearElement = document.getElementById('current-year');
const searchForm = document.querySelector('#search-form');
const searchInput = document.querySelector('#search-input');
const heroSearchForm = document.querySelector('#hero-search-form');
const heroSearchInput = document.querySelector('#hero-search');
const resultsContainer = document.querySelector('#search-results');

// Autocomplete elements
let heroAutocompleteContainer = null;
let mainAutocompleteContainer = null;

// Database data
let databaseData = [];

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
    // Set current year in footer
    const currentYear = new Date().getFullYear();
    currentYearElement.textContent = currentYear;

    // Mobile menu toggle
    if (menuToggle) {
        menuToggle.addEventListener('click', function() {
            this.classList.toggle('active');
            mainNav.classList.toggle('active');
            document.body.classList.toggle('menu-open');
        });
    }

    // Close menu when clicking a link (mobile)
    const navLinks = document.querySelectorAll('nav a');
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            if (window.innerWidth <= 768) {
                menuToggle.classList.remove('active');
                mainNav.classList.remove('active');
                document.body.classList.remove('menu-open');
            }
        });
    });

    // Close menu when clicking outside nav
    document.addEventListener('click', function(event) {
        if (mainNav.classList.contains('active') && 
            !mainNav.contains(event.target) && 
            event.target !== menuToggle && 
            !menuToggle.contains(event.target)) {
            menuToggle.classList.remove('active');
            mainNav.classList.remove('active');
            document.body.classList.remove('menu-open');
        }
        
        // Close autocomplete dropdowns when clicking outside
        if (heroAutocompleteContainer && 
            !heroAutocompleteContainer.contains(event.target) && 
            event.target !== heroSearchInput) {
            heroAutocompleteContainer.style.display = 'none';
        }
        
        if (mainAutocompleteContainer && 
            !mainAutocompleteContainer.contains(event.target) && 
            event.target !== searchInput) {
            mainAutocompleteContainer.style.display = 'none';
        }
    });

    // Smooth scroll for all anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            
            // Skip if it's just "#" (no specific target)
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                // Get header height to use as offset
                const headerHeight = document.querySelector('header').offsetHeight;
                // Add extra padding (20px) for visual comfort
                const scrollOffset = headerHeight + 20;
                
                // Calculate the element's position and apply offset
                const elementPosition = targetElement.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - scrollOffset;
                
                // Scroll to the adjusted position
                window.scrollTo({
                    top: offsetPosition,
                    behavior: "smooth"
                });
            }
        });
    });

    // Load the database
    fetchDatabase();

    // Initialize autocomplete for hero search
    if (heroSearchInput) {
        initializeAutocomplete(heroSearchInput, 'hero');
    }
    
    // Initialize autocomplete for main search
    if (searchInput) {
        initializeAutocomplete(searchInput, 'main');
    }

    // Main search form submission
    if (searchForm) {
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const query = searchInput.value.trim().toUpperCase();
            if (query) {
                // Hide any open autocomplete
                if (mainAutocompleteContainer) {
                    mainAutocompleteContainer.style.display = 'none';
                }
                
                // Hide any backdrop elements
                const backdrops = document.querySelectorAll('.autocomplete-backdrop');
                backdrops.forEach(backdrop => {
                    backdrop.style.display = 'none';
                });
                
                searchDatabase(query);
                // Scroll to results
                resultsContainer.scrollIntoView({ behavior: 'smooth' });
            }
        });
    }

    // Hero search form submission
    if (heroSearchForm) {
        heroSearchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const query = heroSearchInput.value.trim().toUpperCase();
            if (query) {
                // Hide any open autocomplete
                if (heroAutocompleteContainer) {
                    heroAutocompleteContainer.style.display = 'none';
                }
                
                // Hide any backdrop elements
                const backdrops = document.querySelectorAll('.autocomplete-backdrop');
                backdrops.forEach(backdrop => {
                    backdrop.style.display = 'none';
                });
                
                // Get the database section element
                const databaseSection = document.querySelector('#database');
                
                if (databaseSection) {
                    // Get header height to use as offset
                    const headerHeight = document.querySelector('header').offsetHeight;
                    // Add extra padding (20px) for visual comfort
                    const scrollOffset = headerHeight + 20;
                    
                    // Calculate the element's position and apply offset
                    const elementPosition = databaseSection.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.pageYOffset - scrollOffset;
                    
                    // Scroll to the adjusted position
                    window.scrollTo({
                        top: offsetPosition,
                        behavior: "smooth"
                    });
                    
                    // Set the main search input value
                    searchInput.value = query;
                    
                    // Wait for scroll to complete then search
                    setTimeout(() => {
                        searchDatabase(query);
                    }, 500);
                }
            }
        });
    }

    // Initialize scroll indicator functionality
    const scrollIndicator = document.querySelector('.scroll-indicator');
    if (scrollIndicator) {
        scrollIndicator.addEventListener('click', function() {
            const targetSection = document.querySelector('#how-it-works') || document.querySelector('#about');
            if (targetSection) {
                // Get header height to use as offset
                const headerHeight = document.querySelector('header').offsetHeight;
                // Add extra padding (20px) for visual comfort
                const scrollOffset = headerHeight + 20;
                
                // Calculate the element's position and apply offset
                const elementPosition = targetSection.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - scrollOffset;
                
                // Scroll to the adjusted position
                window.scrollTo({
                    top: offsetPosition,
                    behavior: "smooth"
                });
            }
        });
    }
});

// Initialize autocomplete functionality
function initializeAutocomplete(inputElement, type) {
    // Create backdrop element that covers the entire page
    const backdrop = document.createElement('div');
    backdrop.className = 'autocomplete-backdrop';
    document.body.appendChild(backdrop);
    
    // Create autocomplete container - append it to body instead of the form
    // This places it at the root level of the DOM, avoiding stacking context issues
    const autocompleteContainer = document.createElement('div');
    autocompleteContainer.className = 'autocomplete-container';
    document.body.appendChild(autocompleteContainer);
    
    // Store reference based on type
    if (type === 'hero') {
        heroAutocompleteContainer = autocompleteContainer;
    } else {
        mainAutocompleteContainer = autocompleteContainer;
    }
    
    // Hide by default
    autocompleteContainer.style.display = 'none';
    
    // Track current selected item
    let currentFocus = -1;
    
    // Input event listener to show suggestions
    inputElement.addEventListener('input', function() {
        const query = this.value.trim();
        
        // Clear previous results
        autocompleteContainer.replaceChildren();
        
        // Hide if query is empty
        if (!query || !databaseData.length) {
            hideAutocomplete();
            return;
        }
        
        // Get suggestions
        const upperQuery = query.toUpperCase();
        const suggestions = databaseData.filter(item => 
            (item.Ticker && issuerText(item.Ticker, '').toUpperCase().startsWith(upperQuery)) ||
            (item.Company_Name_Issuer && issuerText(item.Company_Name_Issuer, '').toUpperCase().includes(upperQuery))
        ).slice(0, 10); // Limit to 10 results
        
        // If no suggestions, hide container
        if (suggestions.length === 0) {
            hideAutocomplete();
            return;
        }
        
        // Calculate position to place the dropdown below the input
        const inputRect = inputElement.getBoundingClientRect();
        autocompleteContainer.style.position = 'fixed';  // Use fixed positioning
        autocompleteContainer.style.width = `${inputRect.width}px`;
        autocompleteContainer.style.top = `${inputRect.bottom}px`;
        autocompleteContainer.style.left = `${inputRect.left}px`;
        
        // Show backdrop and container
        backdrop.style.display = 'block';
        autocompleteContainer.style.display = 'block';
        
        // Create suggestion items
        suggestions.forEach((company, index) => {
            const suggestionItem = document.createElement('div');
            suggestionItem.className = 'autocomplete-item';
            
            // Display ticker and company name
            const tickerDisplay = issuerText(company.Ticker, '');
            const companyDisplay = issuerText(company.Company_Name_Issuer, 'Unnamed Company');
            
            const tickerLabel = document.createElement('strong');
            tickerLabel.textContent = tickerDisplay;
            suggestionItem.append(tickerLabel, tickerDisplay ? ` - ${companyDisplay}` : companyDisplay);

            // Add click event
            suggestionItem.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                // Store the selection value before hiding the dropdown
                const selectedValue = tickerDisplay || companyDisplay;
                
                // Immediately hide the dropdown before doing anything else
                hideAutocomplete();
                
                // Set the input value
                inputElement.value = selectedValue;
                
                // Set a flag to prevent the dropdown from reappearing due to focus events
                inputElement.setAttribute('data-just-selected', 'true');
                
                // Use setTimeout to allow the DOM to update before proceeding
                setTimeout(() => {
                    // If it's hero search, sync with main search
                    if (type === 'hero') {
                        const databaseSection = document.querySelector('#database');
                        
                        if (databaseSection) {
                            // Get header height to use as offset
                            const headerHeight = document.querySelector('header').offsetHeight;
                            // Add extra padding (20px) for visual comfort
                            const scrollOffset = headerHeight + 20;
                            
                            // Calculate the element's position and apply offset
                            const elementPosition = databaseSection.getBoundingClientRect().top;
                            const offsetPosition = elementPosition + window.pageYOffset - scrollOffset;
                            
                            // Scroll to the adjusted position
                            window.scrollTo({
                                top: offsetPosition,
                                behavior: "smooth"
                            });
                            
                            // Set the main search input value
                            searchInput.value = selectedValue;
                            
                            // Wait for scroll to complete then search
                            setTimeout(() => {
                                // Use exact match search when selecting from dropdown
                                searchDatabase(selectedValue, true);
                                
                                // Clear the flag after search is complete
                                inputElement.removeAttribute('data-just-selected');
                            }, 500);
                        }
                    } else {
                        // Main search - execute search directly with exact match
                        searchDatabase(selectedValue, true);
                        resultsContainer.scrollIntoView({ behavior: 'smooth' });
                        
                        // Clear the flag after search is complete
                        inputElement.removeAttribute('data-just-selected');
                    }
                }, 50); // Small delay to ensure DOM updates
            });
            
            autocompleteContainer.appendChild(suggestionItem);
        });
        
        // Reset current focus
        currentFocus = -1;
    });
    
    // Keyboard navigation
    inputElement.addEventListener('keydown', function(e) {
        const items = autocompleteContainer.querySelectorAll('.autocomplete-item');
        
        if (!items.length) return;
        
        // Down arrow key
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            currentFocus++;
            addActive(items, currentFocus);
        } 
        // Up arrow key
        else if (e.key === 'ArrowUp') {
            e.preventDefault();
            currentFocus--;
            addActive(items, currentFocus);
        } 
        // Enter key
        else if (e.key === 'Enter') {
            e.preventDefault();
            if (currentFocus > -1) {
                // Simulate click on active item
                if (items[currentFocus]) {
                    items[currentFocus].click();
                }
            } else {
                // Submit the form
                if (type === 'hero') {
                    heroSearchForm.dispatchEvent(new Event('submit'));
                } else {
                    searchForm.dispatchEvent(new Event('submit'));
                }
            }
        } 
        // Escape key
        else if (e.key === 'Escape') {
            hideAutocomplete();
        }
    });
    
    // Helper function to manage active items
    function addActive(items, index) {
        // Handle out of bounds
        if (index >= items.length) index = 0;
        if (index < 0) index = items.length - 1;
        
        // Remove active from all items
        Array.from(items).forEach(item => {
            item.classList.remove('autocomplete-active');
        });
        
        // Add active class to current focused item
        items[index].classList.add('autocomplete-active');
        currentFocus = index;
    }
    
    // Helper function to hide autocomplete
    function hideAutocomplete() {
        // Set display: none with !important to force hiding
        autocompleteContainer.style.cssText = 'display: none !important;';
        backdrop.style.cssText = 'display: none !important;';
        currentFocus = -1;
        
        // Hide all backdrops and autocomplete containers on the page for good measure
        document.querySelectorAll('.autocomplete-backdrop, .autocomplete-container').forEach(el => {
            el.style.cssText = 'display: none !important;';
        });
    }
    
    // Focus event to show suggestions if input has content
    inputElement.addEventListener('focus', function(e) {
        // Check if we just selected an item - if so, don't show dropdown again
        if (this.hasAttribute('data-just-selected')) {
            return;
        }
        
        const query = this.value.trim();
        if (query && databaseData.length) {
            // Trigger input event to show suggestions
            // Use a slight delay to prevent focus issues
            setTimeout(() => {
                this.dispatchEvent(new Event('input'));
            }, 10);
        }
    });
    
    // Click on backdrop should close the autocomplete
    backdrop.addEventListener('click', function() {
        hideAutocomplete();
    });
    
    // Handle window resize to reposition dropdown
    window.addEventListener('resize', function() {
        if (autocompleteContainer.style.display === 'block') {
            const inputRect = inputElement.getBoundingClientRect();
            autocompleteContainer.style.width = `${inputRect.width}px`;
            autocompleteContainer.style.top = `${inputRect.bottom}px`;
            autocompleteContainer.style.left = `${inputRect.left}px`;
        }
    });
    
    // Handle scroll to reposition dropdown
    window.addEventListener('scroll', function() {
        if (autocompleteContainer.style.display === 'block') {
            const inputRect = inputElement.getBoundingClientRect();
            autocompleteContainer.style.top = `${inputRect.bottom}px`;
            autocompleteContainer.style.left = `${inputRect.left}px`;
        }
    });
    
    // Global document click handler to close dropdown
    document.addEventListener('click', function(event) {
        // Don't do anything if clicking on the input or inside autocomplete
        if (event.target === inputElement || 
            autocompleteContainer.contains(event.target) || 
            event.target === backdrop) {
            return;
        }
        
        // Otherwise, hide the autocomplete
        hideAutocomplete();
    });
}

// Fetch the database
function fetchDatabase() {
    // Try multiple paths to find the database
    const paths = [
        'data/Issuers/Main_Database.json',
        './data/Issuers/Main_Database.json',
        '../data/Issuers/Main_Database.json',
        '/data/Issuers/Main_Database.json'
    ];
    
    // Try the first path
    tryFetchPath(paths, 0);
}

// Try fetching from a path, and if it fails, try the next one
function tryFetchPath(paths, index) {
    if (index >= paths.length) {
        console.error('Failed to load database from all paths');
        if (resultsContainer) {
            resultsContainer.replaceChildren(issuerMessage('Failed to load database. Please try again later.'));
        }
        return;
    }
    
    const path = paths[index];
    console.log(`Trying to load database from: ${path}`);
    
    fetch(path)
        .then(response => {
            if (!response.ok) {
                throw new Error(`Network response was not ok: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (!Array.isArray(data)) throw new Error('Expected an issuer list');
            databaseData = data.filter(item => item && typeof item === 'object' && !Array.isArray(item));
            console.log(`Database loaded successfully from ${path}`);
        })
        .catch(error => {
            console.error(`Error loading database from ${path}:`, error);
            // Try the next path
            tryFetchPath(paths, index + 1);
        });
}

// Search the database
function searchDatabase(query, exactMatchOnly = false) {
    // Clear previous results
    resultsContainer.replaceChildren();
    
    if (!databaseData.length) {
        resultsContainer.append(issuerMessage('Database not loaded yet. Please try again.'));
        return;
    }
    
    // Filter results
    const upperQuery = query.toUpperCase();
    let results;
    
    if (exactMatchOnly) {
        // Only match exact ticker
        results = databaseData.filter(item => 
            (item.Ticker && issuerText(item.Ticker, '').toUpperCase() === upperQuery)
        );
        
        // If no results with exact ticker, try exact company name
        if (results.length === 0) {
            results = databaseData.filter(item => 
                (item.Company_Name_Issuer && issuerText(item.Company_Name_Issuer, '').toUpperCase() === upperQuery)
            );
        }
    } else {
        // Regular search (partial matches)
        results = databaseData.filter(item => 
            (item.Ticker && issuerText(item.Ticker, '').toUpperCase() === upperQuery) ||
            (item.Company_Name_Issuer && issuerText(item.Company_Name_Issuer, '').toUpperCase().includes(upperQuery))
        );
    }
    
    if (results.length === 0) {
        resultsContainer.append(issuerMessage('No results found'));
        return;
    }
    
    const fragment = document.createDocumentFragment();
    results.forEach(company => fragment.append(createIssuerResult(company)));
    resultsContainer.append(fragment);
}

function issuerText(value, fallback = 'N/A') {
    if (typeof value === 'string') return value.trim() ? value : fallback;
    return typeof value === 'number' && Number.isFinite(value) ? String(value) : fallback;
}

function issuerWebsite(value) {
    if (typeof value !== 'string') return null;
    try {
        const url = new URL(value);
        if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) {
            return url.href;
        }
    } catch {
        // Unavailable URLs are rendered as text, never as a clickable target.
    }
    return null;
}

function issuerMessage(text) {
    const box = document.createElement('div');
    box.className = 'search-result';
    const title = document.createElement('h3');
    title.textContent = text;
    box.append(title);
    return box;
}

function issuerDetail(label, value, { fallback = 'N/A', website = false } = {}) {
    const field = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = label;
    field.append(name, ' ');
    if (website) {
        const href = issuerWebsite(value);
        if (href) {
            const link = document.createElement('a');
            link.href = href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = 'Visit';
            field.append(link);
            return field;
        }
    }
    field.append(website ? fallback : issuerText(value, fallback));
    return field;
}

function issuerSection(label, fields) {
    const section = document.createElement('div');
    section.className = 'result-section';
    const heading = document.createElement('h4');
    heading.textContent = label;
    const details = document.createElement('div');
    details.className = 'result-details';
    fields.forEach(field => details.append(issuerDetail(...field)));
    section.append(heading, details);
    return section;
}

function createIssuerResult(company) {
    const card = issuerMessage(issuerText(company.Company_Name_Issuer, 'Unnamed Company'));
    card.append(
        issuerSection('Company Information', [
            ['Ticker', company.Ticker],
            ['Exchange', company.Exchange],
            ['CUSIP', company.CUSIP],
            ['Shares Outstanding', company.Shares_Outstanding],
            ['CIK', company.CIK],
        ]),
        issuerSection('Direct Registration Information', [
            ['DRS Status', company.DRS, { fallback: 'Not Available' }],
            ['Transfer Agent', company.Transfer_Agent],
            ['Transfer Agent Website', company.TA_URL, { website: true }],
            ['DTC Member Number', company.DTC_Member_Number],
            ['Percent Shares DRSd', company.Percent_Shares_DRSd],
        ]),
        issuerSection('Investor Relations', [
            ['IR Email', company.IR_Emails],
            ['IR Phone', company.IR_Phone_Number],
            ['IR Website', company.IR_URL, { website: true }],
            ['Company Address', company.IR_Company_Address],
        ]),
    );
    return card;
}
