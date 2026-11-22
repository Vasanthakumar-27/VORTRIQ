# Admin Scenario Import Feature ✅

## Overview
Admins can now upload JSON files to import new scenarios directly through the web interface. Imported scenarios are immediately available to all users without requiring any system restart.

---

## How It Works

### 1. **Admin Navigation**
- Navigate to **Admin** page
- Click **Upload Scenarios** button in the navbar
- Opens dedicated import page at `/admin/import-scenarios`

### 2. **File Upload Process**
- Select a JSON file from your computer
- Click **Import Scenarios** button
- File is validated and processed
- Real-time feedback on success/failures

### 3. **Immediate Availability**
- Imported scenarios appear in Learning/Practice/Challenge pages instantly
- Users see new scenarios in their language filters
- Cache is automatically invalidated after import
- No page refresh needed on user side

---

## JSON File Format

### Required Fields
```json
{
  "title": "Scenario Title",
  "description": "What the user should debug",
  "buggy_code": "Code with the bug",
  "expected_output": "What correct code should output",
  "mode": "learning",          // learning | practice | challenge
  "difficulty": "beginner"     // beginner | intermediate | advanced
}
```

### Optional Fields
```json
{
  "hint": "Helpful hint for users",
  "explanation": "Show after solving",
  "bug_type": "ZeroDivisionError",
  "language": "python",        // python | javascript | java | cpp
  "order_index": 1,            // Display order (default: 99)
  "scenario_type": "debugging",
  "time_limit": null           // Seconds (null = no limit)
}
```

### Complete Example
```json
[
  {
    "title": "Fix Divide by Zero Error",
    "description": "Debug the function that crashes when dividing by zero",
    "buggy_code": "def divide(a, b):\n    return a / b",
    "expected_output": "Should return None or raise ValueError",
    "hint": "Check if the divisor is zero before division",
    "explanation": "Always validate input before performing division",
    "bug_type": "ZeroDivisionError",
    "mode": "learning",
    "difficulty": "beginner",
    "language": "python",
    "order_index": 1
  },
  {
    "title": "Off-by-One Loop Error",
    "description": "Fix the loop that processes array incorrectly",
    "buggy_code": "function processArray(arr) {\n  for(let i = 0; i <= arr.length; i++) {\n    console.log(arr[i]);\n  }\n}",
    "expected_output": "Print all array elements without error",
    "hint": "Array indices are 0-based and use <, not <=",
    "explanation": "Loop condition should be i < arr.length",
    "bug_type": "IndexError",
    "mode": "practice",
    "difficulty": "beginner",
    "language": "javascript",
    "order_index": 2
  }
]
```

---

## Import Results

After importing a file, you'll see:

### Success Metrics
- **Added**: Number of new scenarios created
- **Updated**: Number of existing scenarios (by title) that were updated
- **Skipped**: Number of scenarios skipped due to errors

### Warnings
- Missing required fields
- Invalid mode (not learning/practice/challenge)
- Invalid difficulty (not beginner/intermediate/advanced)
- Database errors

### Example Success
```
✅ Import complete! Added 12, Updated 3

Added: 12
Updated: 3
Skipped: 0
```

---

## Backend Implementation

### New Service: `scenario_import.py`
```python
def import_scenarios_from_json(
    json_data: str,
    db: Session,
) -> Tuple[int, int, int, List[str]]:
    """
    Import scenarios from JSON.
    
    Returns:
        (added_count, updated_count, skipped_count, error_list)
    """
```

**Features:**
- Validates JSON structure
- Maps mode and difficulty values
- Creates new scenarios or updates existing (by title)
- Invalidates cache after commit
- Transactional (all-or-nothing)
- Detailed error reporting

### New Endpoint: `POST /api/v1/admin/import-scenarios`
```
Requires: Admin authentication
Content-Type: multipart/form-data
Body: file (JSON file)

Returns: {
  "added": int,
  "updated": int,
  "skipped": int,
  "errors": [string]
}
```

**Example:**
```bash
curl -X POST \
  -H "Authorization: Bearer <token>" \
  -F "file=@scenarios.json" \
  http://localhost:8000/api/v1/admin/import-scenarios
```

### Updated Routes: `admin.py`
- Added `ScenarioImportResult` response schema
- Added `import_scenarios_upload` endpoint
- Integrated `scenario_import` service

---

## Frontend Implementation

### New Page: `/admin/import-scenarios`
```
Features:
✅ File drag-and-drop
✅ File size display
✅ Real-time import feedback
✅ Error display with details
✅ Result summary (added/updated/skipped)
✅ Example JSON template
✅ Download example button
✅ Field documentation
✅ Admin-only access
```

### Frontend API: `adminApi.importScenariosFromFile()`
```typescript
importScenariosFromFile: async (file: File) => {
  // Uploads file via multipart/form-data
  // Returns import results
}
```

### UI Components
1. **File Input**: Drag-and-drop or click to select
2. **Import Button**: Disabled until file selected
3. **Results Panel**: Shows added/updated/skipped with icon
4. **Error List**: Scrollable list of issues
5. **Helper Section**: Format guide and example
6. **Documentation**: Required and optional field explanations

---

## Usage Workflow

### Step 1: Prepare JSON File
Create `scenarios.json` with your scenario data:
```json
[
  {
    "title": "Your Scenario",
    "description": "...",
    "buggy_code": "...",
    "expected_output": "...",
    "mode": "learning",
    "difficulty": "beginner"
  }
]
```

### Step 2: Navigate to Import Page
1. Go to Admin page
2. Click "Upload Scenarios" button
3. Opens `/admin/import-scenarios`

### Step 3: Select & Upload File
1. Click file area or drag-and-drop
2. Select your JSON file
3. Click "Import Scenarios"
4. Wait for processing

### Step 4: Review Results
- Check import summary
- Review any warnings
- Verify in Learning/Practice/Challenge pages

### Step 5: Verify in User Interface
- Go to Learning page
- Use language filter to confirm
- New scenarios should appear instantly

---

## Database Behavior

### New Scenarios
- Insert as new row
- Set `is_active = True`
- Assigned default `order_index` if not provided

### Existing Scenarios (by title)
- Updates all fields except ID
- Preserves progress data (separate table)
- Useful for fixing content without losing user data

### Cache Invalidation
- Automatic after successful import
- Users see changes immediately
- No need for system restart

---

## Error Handling

### File Validation
- Must be valid JSON
- Must be array of objects
- File size limit: ~10MB (standard)

### Row Validation
- Checks `title` uniqueness
- Maps mode values (learning, practice, challenge)
- Maps difficulty values (beginner, intermediate, advanced)
- Handles missing optional fields gracefully

### Detailed Error Messages
```
Row 0: Missing 'title'
Row 1 ('My Scenario'): Unknown mode 'test'
Row 2 ('Another'): Database error: ...
```

---

## API Integration

### Authentication
- Requires `user.is_admin == True`
- Uses Bearer token from login
- Returns 403 if not admin

### File Upload
- Multipart form-data
- Field name: `file`
- Accept: `*.json`

### Response
```json
{
  "added": 5,
  "updated": 2,
  "skipped": 1,
  "errors": [
    "Row 3: Missing 'buggy_code'"
  ]
}
```

---

## Files Created/Modified

### Backend
- ✅ **Created**: `backend/app/services/scenario_import.py` - Import logic service
- ✅ **Modified**: `backend/app/api/routes/admin.py` - Added import endpoint

### Frontend
- ✅ **Created**: `frontend/src/app/admin/import-scenarios/page.tsx` - Import page UI
- ✅ **Modified**: `frontend/src/lib/api.ts` - Added `importScenariosFromFile()` method
- ✅ **Modified**: `frontend/src/app/admin/page.tsx` - Added upload link

---

## Testing

### Manual Testing Steps
1. **Admin navigation**: Admin → Upload Scenarios ✅
2. **File selection**: Select JSON file ✅
3. **Import**: Click import, see results ✅
4. **Verification**: Check Learning page for new scenarios ✅
5. **Language filter**: Filter by language to confirm ✅
6. **Error handling**: Try invalid JSON, see error ✅

### Test Cases
```
✓ Valid single scenario
✓ Valid multiple scenarios (10+)
✓ Update existing scenario (by title)
✓ Missing required 'title' field
✓ Invalid JSON structure
✓ Unknown mode value
✓ Unknown difficulty value
✓ Empty JSON array
```

---

## Maintenance

### Monitoring
- Check server logs for import errors
- Monitor database size growth
- Verify cache invalidation working

### Troubleshooting
- **Import fails silently**: Check server logs
- **Scenarios not visible**: Clear browser cache
- **Duplicate entries**: Title already exists (will update)

### Cleanup
- Soft-delete inactive scenarios via admin UI
- Import overwrites by title automatically
- No duplicate data if re-importing same file

---

## Security

### Authorization
✅ Admin-only endpoint
✅ User must be authenticated
✅ Must have `is_admin=True`

### Input Validation
✅ JSON schema validation
✅ Field type checking
✅ Maximum file size
✅ Injection prevention (parameterized queries)

### Data Integrity
✅ Transaction-based (all-or-nothing)
✅ Rollback on error
✅ Cache invalidation guarantee

---

## Future Enhancements
- [ ] Bulk export scenarios as JSON
- [ ] Import progress indicator for large files
- [ ] Template generation from existing scenarios
- [ ] Import scheduling/automation
- [ ] Version history for imports
