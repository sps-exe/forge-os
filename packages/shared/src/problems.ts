export interface Problem {
  slug: string
  title: string
  level: 'Easy' | 'Medium' | 'Hard'
  topic: string
  round: number
}

/** Six free LeetCode problems for each topic. The first two are round 1, then round 2, then round 3. */
const TOPICS: Record<string, [slug: string, title: string, level: Problem['level']][]> = {
  'Arrays and hash maps': [
    ['two-sum', 'Two Sum', 'Easy'],
    ['contains-duplicate', 'Contains Duplicate', 'Easy'],
    ['group-anagrams', 'Group Anagrams', 'Medium'],
    ['top-k-frequent-elements', 'Top K Frequent Elements', 'Medium'],
    ['product-of-array-except-self', 'Product of Array Except Self', 'Medium'],
    ['longest-consecutive-sequence', 'Longest Consecutive Sequence', 'Medium'],
  ],
  'Two pointers': [
    ['valid-palindrome', 'Valid Palindrome', 'Easy'],
    ['move-zeroes', 'Move Zeroes', 'Easy'],
    ['two-sum-ii-input-array-is-sorted', 'Two Sum II - Input Array Is Sorted', 'Medium'],
    ['3sum', '3Sum', 'Medium'],
    ['container-with-most-water', 'Container With Most Water', 'Medium'],
    ['trapping-rain-water', 'Trapping Rain Water', 'Hard'],
  ],
  'Sliding window': [
    ['best-time-to-buy-and-sell-stock', 'Best Time to Buy and Sell Stock', 'Easy'],
    ['maximum-average-subarray-i', 'Maximum Average Subarray I', 'Easy'],
    [
      'longest-substring-without-repeating-characters',
      'Longest Substring Without Repeating Characters',
      'Medium',
    ],
    [
      'longest-repeating-character-replacement',
      'Longest Repeating Character Replacement',
      'Medium',
    ],
    ['permutation-in-string', 'Permutation in String', 'Medium'],
    ['minimum-window-substring', 'Minimum Window Substring', 'Hard'],
  ],
  Stacks: [
    ['valid-parentheses', 'Valid Parentheses', 'Easy'],
    ['implement-queue-using-stacks', 'Implement Queue using Stacks', 'Easy'],
    ['min-stack', 'Min Stack', 'Medium'],
    ['evaluate-reverse-polish-notation', 'Evaluate Reverse Polish Notation', 'Medium'],
    ['daily-temperatures', 'Daily Temperatures', 'Medium'],
    ['largest-rectangle-in-histogram', 'Largest Rectangle in Histogram', 'Hard'],
  ],
  'Binary search': [
    ['binary-search', 'Binary Search', 'Easy'],
    ['first-bad-version', 'First Bad Version', 'Easy'],
    ['search-a-2d-matrix', 'Search a 2D Matrix', 'Medium'],
    ['koko-eating-bananas', 'Koko Eating Bananas', 'Medium'],
    ['find-minimum-in-rotated-sorted-array', 'Find Minimum in Rotated Sorted Array', 'Medium'],
    ['search-in-rotated-sorted-array', 'Search in Rotated Sorted Array', 'Medium'],
  ],
  'Linked lists': [
    ['reverse-linked-list', 'Reverse Linked List', 'Easy'],
    ['merge-two-sorted-lists', 'Merge Two Sorted Lists', 'Easy'],
    ['linked-list-cycle', 'Linked List Cycle', 'Easy'],
    ['remove-nth-node-from-end-of-list', 'Remove Nth Node From End of List', 'Medium'],
    ['reorder-list', 'Reorder List', 'Medium'],
    ['lru-cache', 'LRU Cache', 'Medium'],
  ],
  Trees: [
    ['invert-binary-tree', 'Invert Binary Tree', 'Easy'],
    ['maximum-depth-of-binary-tree', 'Maximum Depth of Binary Tree', 'Easy'],
    ['binary-tree-level-order-traversal', 'Binary Tree Level Order Traversal', 'Medium'],
    ['validate-binary-search-tree', 'Validate Binary Search Tree', 'Medium'],
    ['kth-smallest-element-in-a-bst', 'Kth Smallest Element in a BST', 'Medium'],
    [
      'construct-binary-tree-from-preorder-and-inorder-traversal',
      'Construct Binary Tree from Preorder and Inorder Traversal',
      'Medium',
    ],
  ],
  Heaps: [
    ['last-stone-weight', 'Last Stone Weight', 'Easy'],
    ['kth-largest-element-in-a-stream', 'Kth Largest Element in a Stream', 'Easy'],
    ['kth-largest-element-in-an-array', 'Kth Largest Element in an Array', 'Medium'],
    ['k-closest-points-to-origin', 'K Closest Points to Origin', 'Medium'],
    ['task-scheduler', 'Task Scheduler', 'Medium'],
    ['find-median-from-data-stream', 'Find Median from Data Stream', 'Hard'],
  ],
  Graphs: [
    ['flood-fill', 'Flood Fill', 'Easy'],
    ['find-the-town-judge', 'Find the Town Judge', 'Easy'],
    ['number-of-islands', 'Number of Islands', 'Medium'],
    ['clone-graph', 'Clone Graph', 'Medium'],
    ['course-schedule', 'Course Schedule', 'Medium'],
    ['rotting-oranges', 'Rotting Oranges', 'Medium'],
  ],
  Backtracking: [
    ['subsets', 'Subsets', 'Medium'],
    ['permutations', 'Permutations', 'Medium'],
    ['combination-sum', 'Combination Sum', 'Medium'],
    ['letter-combinations-of-a-phone-number', 'Letter Combinations of a Phone Number', 'Medium'],
    ['word-search', 'Word Search', 'Medium'],
    ['n-queens', 'N-Queens', 'Hard'],
  ],
  'Dynamic programming': [
    ['climbing-stairs', 'Climbing Stairs', 'Easy'],
    ['min-cost-climbing-stairs', 'Min Cost Climbing Stairs', 'Easy'],
    ['house-robber', 'House Robber', 'Medium'],
    ['coin-change', 'Coin Change', 'Medium'],
    ['longest-increasing-subsequence', 'Longest Increasing Subsequence', 'Medium'],
    ['longest-common-subsequence', 'Longest Common Subsequence', 'Medium'],
  ],
  'Greedy and intervals': [
    ['assign-cookies', 'Assign Cookies', 'Easy'],
    ['summary-ranges', 'Summary Ranges', 'Easy'],
    ['maximum-subarray', 'Maximum Subarray', 'Medium'],
    ['jump-game', 'Jump Game', 'Medium'],
    ['merge-intervals', 'Merge Intervals', 'Medium'],
    ['non-overlapping-intervals', 'Non-overlapping Intervals', 'Medium'],
  ],
}

export const PROBLEMS: Problem[] = Object.entries(TOPICS).flatMap(([topic, list]) =>
  list.map(([slug, title, level], i) => ({
    slug,
    title,
    level,
    topic,
    round: Math.floor(i / 2) + 1,
  })),
)

export const problemUrl = (slug: string) => `https://leetcode.com/problems/${slug}/`

export const problemAt = (url: string | null) => {
  const slug = url?.match(/^https:\/\/leetcode\.com\/problems\/([\w-]+)/)?.[1]
  return PROBLEMS.find((p) => p.slug === slug)
}
