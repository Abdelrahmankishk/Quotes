(function () {
  "use strict";

  var EXIT_MS = 180; // keep in sync with --dur-exit in css/style.css
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  var exitTimers = new WeakMap(); // card -> timeout id
  var tickets = new WeakMap(); // card -> latest call number, ignores stale frames
  var revealed = new WeakSet(); // elements that already played their entrance

  function nextTicket(card) {
    var n = (tickets.get(card) || 0) + 1;
    tickets.set(card, n);
    return n;
  }

  function afterTwoFrames(fn) {
    requestAnimationFrame(function () {
      requestAnimationFrame(fn);
    });
  }

  function toList(input) {
    if (!input) return [];
    if (input.nodeType === 1) return [input];
    return Array.prototype.slice.call(input);
  }

  /**
   * quoteExit(card) -> Promise
   * Fades the current quote and author out (fast).
   * Call first, wait for the promise, then change the text.
   */
  function quoteExit(card) {
    return new Promise(function (resolve) {
      if (!card) {
        resolve();
        return;
      }
      clearTimeout(exitTimers.get(card));
      nextTicket(card);
      card.classList.remove("is-entering", "has-error");
      card.classList.add("is-leaving");
      if (reduceMotion.matches) {
        resolve();
        return;
      }
      exitTimers.set(card, setTimeout(resolve, EXIT_MS));
    });
  }

  /**
   * quoteEnter(card)
   * Plays the entrance for the new quote and author, turns the back sheet,
   * and switches the card out of its empty, loading and error states.
   * Call right after you have put the new text into #quote and #author.
   */
  function quoteEnter(card) {
    if (!card) return;
    clearTimeout(exitTimers.get(card));
    var ticket = nextTicket(card);

    card.classList.remove("is-loading", "has-error", "is-entering");
    card.classList.add("has-quote", "is-leaving");
    card.classList.toggle("is-alt");
    card.removeAttribute("aria-busy");

    if (reduceMotion.matches) {
      card.classList.remove("is-leaving");
      return;
    }

    afterTwoFrames(function () {
      if (tickets.get(card) !== ticket) return;
      card.classList.add("is-entering");
      card.classList.remove("is-leaving");
    });
  }

  /**
   * showSkeleton(card)
   * Shows the loading placeholder inside the card (same size as the quote).
   * Call when you start fetching.
   */
  function showSkeleton(card) {
    if (!card) return;
    nextTicket(card);
    card.classList.remove("has-error", "is-leaving", "is-entering");
    card.classList.add("is-loading");
    card.setAttribute("aria-busy", "true");
  }

  /**
   * hideSkeleton(card)
   * Hides the loading placeholder without playing the quote entrance.
   * quoteEnter() and showError() already do this, so you rarely need it.
   */
  function hideSkeleton(card) {
    if (!card) return;
    card.classList.remove("is-loading");
    card.removeAttribute("aria-busy");
  }

  /**
   * showError(card)
   * Shows the error message inside the card.
   * Call when your fetch fails.
   */
  function showError(card) {
    if (!card) return;
    nextTicket(card);
    card.classList.remove("is-loading", "is-leaving", "is-entering");
    card.classList.add("has-error");
    card.removeAttribute("aria-busy");
  }

  /**
   * clearError(card)
   * Hides the error message.
   * Call when you start a new attempt, if you do not call showSkeleton().
   */
  function clearError(card) {
    if (!card) return;
    card.classList.remove("has-error");
  }

  /**
   * spinIcon(button)
   * Spins the refresh icon once on the button you pass in.
   * Call inside newQuote(), on the click.
   */
  function spinIcon(button) {
    if (!button || reduceMotion.matches) return;
    var icon = button.querySelector(".btn-icon");
    if (!icon) return;

    function done() {
      button.classList.remove("is-spinning");
      icon.removeEventListener("animationend", done);
    }

    icon.removeEventListener("animationend", done);
    button.classList.remove("is-spinning");
    afterTwoFrames(function () {
      icon.addEventListener("animationend", done);
      button.classList.add("is-spinning");
    });
  }

  /**
   * revealElements(elements)
   * Plays the entrance once for elements you insert later (cards, results).
   * Accepts one element, an array, or a NodeList. Set --i on each element
   * (style="--i: 2") for the stagger. Elements that already played are skipped.
   */
  function revealElements(elements) {
    var fresh = toList(elements).filter(function (el) {
      return !revealed.has(el);
    });
    if (!fresh.length) return;

    fresh.forEach(function (el) {
      revealed.add(el);
    });
    if (reduceMotion.matches) return;

    fresh.forEach(function (el) {
      el.classList.add("reveal");
    });
    afterTwoFrames(function () {
      fresh.forEach(function (el) {
        el.classList.add("is-in");
      });
    });
  }

  window.quoteExit = quoteExit;
  window.quoteEnter = quoteEnter;
  window.showSkeleton = showSkeleton;
  window.hideSkeleton = hideSkeleton;
  window.showError = showError;
  window.clearError = clearError;
  window.spinIcon = spinIcon;
  window.revealElements = revealElements;
})();
