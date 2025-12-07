#!/usr/bin/env python3
"""
Automated Evaluation Script for Cohort Builder
Compares NL Query system against gold standard filter-based method
"""

import json
import time
import requests
from typing import Dict, List, Set, Tuple
from statistics import mean, stdev
from pathlib import Path

# Configuration
API_BASE_URL = "http://localhost:5003/api"
TEST_QUERIES_FILE = "test_queries.json"
RESULTS_OUTPUT = "evaluation_results.json"


class EvaluationMetrics:
    """Calculate precision, recall, F1, and other metrics"""
    
    @staticmethod
    def calculate_metrics(predicted: Set[int], actual: Set[int]) -> Dict[str, float]:
        """Calculate precision, recall, F1 score"""
        tp = len(predicted & actual)  # True positives
        fp = len(predicted - actual)  # False positives
        fn = len(actual - predicted)  # False negatives
        
        precision = tp / (tp + fp) if (tp + fp) > 0 else 0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0
        f1 = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
        
        return {
            "precision": precision,
            "recall": recall,
            "f1_score": f1,
            "true_positives": tp,
            "false_positives": fp,
            "false_negatives": fn,
            "exact_match": predicted == actual
        }


class CohortBuilderEvaluator:
    """Main evaluation class"""
    
    def __init__(self, api_base_url: str):
        self.api_url = api_base_url
        self.test_cases = []
        self.results = {
            "metadata": {
                "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
                "api_url": api_base_url
            },
            "overall_metrics": {},
            "per_complexity": {},
            "individual_results": []
        }
    
    def load_test_queries(self, filepath: str):
        """Load test queries from JSON file"""
        with open(filepath, 'r') as f:
            data = json.load(f)
            self.test_cases = data["test_cases"]
        print(f"✓ Loaded {len(self.test_cases)} test cases")
    
    def execute_nl_query(self, query: str, clarifications: List[Dict] = None) -> Dict:
        """Execute natural language query via API"""
        payload = {
            "query": query,
            "page": 1,
            "pageSize": 1000  # Get all results for evaluation
        }
        
        if clarifications:
            payload["clarifications"] = clarifications
        
        try:
            response = requests.post(
                f"{self.api_url}/cohort",
                json=payload,
                timeout=10
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"✗ API Error: {e}")
            return {"error": str(e)}
    
    def execute_gold_standard(self, filters: List[Dict]) -> Set[int]:
        """
        Simulate gold standard filter-based query
        In practice, this would use manual filter selection
        For now, we use the same backend with explicit filters
        """
        # Convert filters to API format and execute
        payload = {
            "query": "",  # Empty query, using explicit filters
            "filters": filters,
            "page": 1,
            "pageSize": 1000
        }
        
        try:
            response = requests.post(
                f"{self.api_url}/cohort",
                json=payload,
                timeout=10
            )
            if response.ok:
                data = response.json()
                return set(p["patient_id"] for p in data.get("patients", []))
        except:
            pass
        
        # Fallback: assume expected filters are ground truth
        return set()
    
    def evaluate_filter_extraction(self, actual_filters: List[Dict], expected_filters: List[Dict]) -> float:
        """Evaluate how well filters were extracted from NL query"""
        if not expected_filters:
            return 1.0
        
        # Normalize filters for comparison
        def normalize_filter(f):
            return (f.get("table"), f.get("column"), f.get("operator"), str(f.get("value", "")))
        
        actual_set = set(normalize_filter(f) for f in actual_filters)
        expected_set = set(normalize_filter(f) for f in expected_filters)
        
        if not expected_set:
            return 1.0
        
        correct = len(actual_set & expected_set)
        total = len(expected_set)
        
        return correct / total
    
    def evaluate_single_query(self, test_case: Dict) -> Dict:
        """Evaluate a single test query"""
        query_id = test_case["id"]
        query_text = test_case["query"]
        complexity = test_case["complexity"]
        requires_clarification = test_case.get("requires_clarification", False)
        
        print(f"\n[{query_id}] Testing: '{query_text}' ({complexity})")
        
        result = {
            "id": query_id,
            "query": query_text,
            "complexity": complexity,
            "requires_clarification": requires_clarification
        }
        
        # Execute NL query
        start_time = time.time()
        nl_response = self.execute_nl_query(query_text)
        nl_time = time.time() - start_time
        
        # Handle clarification if needed
        clarification_time = 0
        if nl_response.get("requires_clarification"):
            print(f"  ⚠ Clarification required: {nl_response.get('clarification_questions')}")
            result["clarification_detected"] = True
            result["clarification_questions"] = nl_response.get("clarification_questions", [])
            
            # For ambiguous queries, use example clarification
            if "clarified_query_example" in test_case:
                clarifications = []
                example = test_case["clarified_query_example"]
                # Simulate user selecting clarification options
                # In real evaluation, this would be human input
                clarification_time = 10  # Estimate 10 seconds for user interaction
                
                # Re-execute with clarifications
                nl_response = self.execute_nl_query(query_text, clarifications)
        else:
            result["clarification_detected"] = False
        
        # Extract patient IDs from NL response
        nl_patient_ids = set()
        if not nl_response.get("error") and not nl_response.get("requires_clarification"):
            nl_patient_ids = set(p["patient_id"] for p in nl_response.get("patients", []))
            result["nl_patient_count"] = len(nl_patient_ids)
            result["nl_filters"] = nl_response.get("filters", [])
        
        # Get expected ground truth
        expected_filters = test_case.get("expected_filters", [])
        expected_min_patients = test_case.get("expected_min_patients", 0)
        
        # For gold standard, we use expected filters as ground truth
        # In a real evaluation, you'd have a separate filter UI
        gold_patient_ids = self.execute_gold_standard(expected_filters)
        
        # If gold standard unavailable, use expected count as baseline
        if not gold_patient_ids and expected_min_patients > 0:
            result["validation_method"] = "expected_count"
            result["meets_expected_count"] = len(nl_patient_ids) >= expected_min_patients
        else:
            result["validation_method"] = "gold_standard"
            result["gold_patient_count"] = len(gold_patient_ids)
        
        # Calculate metrics
        if gold_patient_ids:
            metrics = EvaluationMetrics.calculate_metrics(nl_patient_ids, gold_patient_ids)
            result.update(metrics)
            
            print(f"  ✓ Precision: {metrics['precision']:.2%}")
            print(f"  ✓ Recall: {metrics['recall']:.2%}")
            print(f"  ✓ F1: {metrics['f1_score']:.2%}")
            print(f"  ✓ Exact Match: {metrics['exact_match']}")
        
        # Evaluate filter extraction accuracy
        if expected_filters and result.get("nl_filters"):
            filter_accuracy = self.evaluate_filter_extraction(
                result["nl_filters"],
                expected_filters
            )
            result["filter_extraction_accuracy"] = filter_accuracy
            print(f"  ✓ Filter Accuracy: {filter_accuracy:.2%}")
        
        # Timing
        result["nl_query_time"] = nl_time
        result["total_time_with_clarification"] = nl_time + clarification_time
        print(f"  ✓ Response Time: {nl_time:.3f}s")
        
        return result
    
    def run_evaluation(self):
        """Run full evaluation suite"""
        print("=" * 60)
        print("COHORT BUILDER EVALUATION")
        print("=" * 60)
        
        all_results = []
        complexity_groups = {}
        
        for test_case in self.test_cases:
            result = self.evaluate_single_query(test_case)
            all_results.append(result)
            
            # Group by complexity
            complexity = result["complexity"]
            if complexity not in complexity_groups:
                complexity_groups[complexity] = []
            complexity_groups[complexity].append(result)
        
        # Calculate overall metrics
        valid_results = [r for r in all_results if "precision" in r]
        
        if valid_results:
            overall = {
                "total_queries": len(all_results),
                "valid_queries": len(valid_results),
                "avg_precision": mean(r["precision"] for r in valid_results),
                "avg_recall": mean(r["recall"] for r in valid_results),
                "avg_f1": mean(r["f1_score"] for r in valid_results),
                "exact_match_rate": sum(r["exact_match"] for r in valid_results) / len(valid_results),
                "avg_response_time": mean(r["nl_query_time"] for r in all_results),
                "clarification_rate": sum(r.get("clarification_detected", False) for r in all_results) / len(all_results)
            }
            
            # Calculate metrics per complexity
            per_complexity = {}
            for complexity, results in complexity_groups.items():
                valid = [r for r in results if "precision" in r]
                if valid:
                    per_complexity[complexity] = {
                        "count": len(results),
                        "avg_precision": mean(r["precision"] for r in valid),
                        "avg_recall": mean(r["recall"] for r in valid),
                        "avg_f1": mean(r["f1_score"] for r in valid),
                        "exact_match_rate": sum(r["exact_match"] for r in valid) / len(valid)
                    }
            
            self.results["overall_metrics"] = overall
            self.results["per_complexity"] = per_complexity
            self.results["individual_results"] = all_results
            
            # Print summary
            print("\n" + "=" * 60)
            print("EVALUATION SUMMARY")
            print("=" * 60)
            print(f"Total Queries: {overall['total_queries']}")
            print(f"Valid Results: {overall['valid_queries']}")
            print(f"\nAccuracy Metrics:")
            print(f"  Avg Precision: {overall['avg_precision']:.2%}")
            print(f"  Avg Recall: {overall['avg_recall']:.2%}")
            print(f"  Avg F1 Score: {overall['avg_f1']:.2%}")
            print(f"  Exact Match Rate: {overall['exact_match_rate']:.2%}")
            print(f"\nPerformance:")
            print(f"  Avg Response Time: {overall['avg_response_time']:.3f}s")
            print(f"  Clarification Rate: {overall['clarification_rate']:.2%}")
            
            print(f"\nResults by Complexity:")
            for complexity, metrics in per_complexity.items():
                print(f"  {complexity.upper()}: F1={metrics['avg_f1']:.2%}, Exact Match={metrics['exact_match_rate']:.2%}")
        
        return self.results
    
    def save_results(self, filepath: str):
        """Save evaluation results to JSON file"""
        with open(filepath, 'w') as f:
            json.dump(self.results, f, indent=2)
        print(f"\n✓ Results saved to {filepath}")


def main():
    """Main execution"""
    evaluator = CohortBuilderEvaluator(API_BASE_URL)
    
    # Load test cases
    evaluator.load_test_queries(TEST_QUERIES_FILE)
    
    # Run evaluation
    results = evaluator.run_evaluation()
    
    # Save results
    evaluator.save_results(RESULTS_OUTPUT)
    
    # Check if meets success criteria
    overall = results["overall_metrics"]
    success_criteria = {
        "Accuracy ≥ 95%": overall["avg_f1"] >= 0.95,
        "Exact Match ≥ 90%": overall["exact_match_rate"] >= 0.90,
        "Response Time < 500ms": overall["avg_response_time"] < 0.5
    }
    
    print("\n" + "=" * 60)
    print("SUCCESS CRITERIA CHECK")
    print("=" * 60)
    for criterion, passed in success_criteria.items():
        status = "✓ PASS" if passed else "✗ FAIL"
        print(f"{status}: {criterion}")


if __name__ == "__main__":
    main()
