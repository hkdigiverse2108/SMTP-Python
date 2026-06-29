from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Optional, List
from app.models.video import Video, VideoProgress
from app.models.user import User
from app.schemas.schemas import VideoCreate, VideoUpdate, VideoProgressUpdate, ApiResponse
from app.utils.auth_deps import get_current_user, RoleChecker
from app.utils.pagination import get_paginated_list

router = APIRouter(prefix="/api/v1/videos", tags=["Videos & Progress"])

super_admin_only = RoleChecker(["super_admin"])
allowed_roles = RoleChecker(["super_admin", "school_admin", "student"])

@router.get("")
async def list_videos(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    search: Optional[str] = Query(None),
    all: bool = Query(False),
    current_user = Depends(allowed_roles)
):
    res = await get_paginated_list(
        model=Video,
        page=page,
        limit=limit,
        search=search,
        search_fields=["title", "description"],
        all_records=all
    )
    return res

@router.get("/student")
async def list_student_videos(current_user = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=400, detail="Only students can access student videos list")
        
    videos = await Video.find(Video.isActive == True).to_list()
    
    enriched = []
    for vid in videos:
        progress = await VideoProgress.find_one(
            VideoProgress.videoId == str(vid.id),
            VideoProgress.studentId == str(current_user.id),
            VideoProgress.isActive == True
        )
        vid_dict = vid.model_dump()
        vid_dict["id"] = str(vid.id)
        vid_dict["watchedSeconds"] = progress.watchedSeconds if progress else 0.0
        vid_dict["isCompleted"] = progress.isCompleted if progress else False
        enriched.append(vid_dict)
        
    return {"success": True, "data": enriched}

@router.get("/{id}")
async def get_video(id: str, current_user = Depends(allowed_roles)):
    video = await Video.get(id)
    if not video or not video.isActive:
        raise HTTPException(status_code=404, detail="Video not found")
        
    res_data = video.model_dump()
    res_data["id"] = str(video.id)
    
    # If student is viewing, attach their progress
    if current_user.role == "student":
        progress = await VideoProgress.find_one(
            VideoProgress.videoId == id,
            VideoProgress.studentId == str(current_user.id),
            VideoProgress.isActive == True
        )
        res_data["watchedSeconds"] = progress.watchedSeconds if progress else 0.0
        res_data["isCompleted"] = progress.isCompleted if progress else False
        
    return {"success": True, "data": res_data}

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_video(body: VideoCreate, current_user = Depends(super_admin_only)):
    video = Video(
        title=body.title,
        youtubeUrl=body.youtubeUrl,
        description=body.description,
        checkpoints=body.checkpoints
    )
    await video.insert()
    return {"success": True, "data": video, "message": "Created"}

@router.put("/{id}")
async def update_video(id: str, body: VideoUpdate, current_user = Depends(super_admin_only)):
    video = await Video.get(id)
    if not video or not video.isActive:
        raise HTTPException(status_code=404, detail="Video not found")
        
    update_data = body.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(video, k, v)
        
    await video.save()
    return {"success": True, "data": video}

@router.delete("/{id}")
async def delete_video(id: str, current_user = Depends(super_admin_only)):
    video = await Video.get(id)
    if not video or not video.isActive:
        raise HTTPException(status_code=404, detail="Video not found")
        
    video.isActive = False
    await video.save()
    return {"success": True, "message": "Deleted successfully"}

@router.post("/{id}/progress", response_model=ApiResponse)
async def save_progress(id: str, body: VideoProgressUpdate, current_user = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=400, detail="Only students can update video progress")
        
    video = await Video.get(id)
    if not video or not video.isActive:
        raise HTTPException(status_code=404, detail="Video not found")
        
    progress = await VideoProgress.find_one(
        VideoProgress.videoId == id,
        VideoProgress.studentId == str(current_user.id),
        VideoProgress.isActive == True
    )
    if not progress:
        progress = VideoProgress(
            videoId=id,
            studentId=str(current_user.id),
            watchedSeconds=body.watchedSeconds,
            isCompleted=body.isCompleted
        )
        await progress.insert()
    else:
        # Update progress if watched seconds is greater
        if body.watchedSeconds > progress.watchedSeconds:
            progress.watchedSeconds = body.watchedSeconds
        if body.isCompleted:
            progress.isCompleted = True
        await progress.save()
        
    return {"success": True, "message": "Progress saved"}

@router.post("/{id}/checkpoint")
async def submit_checkpoint_quiz(id: str, body: dict, current_user = Depends(get_current_user)):
    # Submit checkpoint answers: body like {"checkpointIndex": 0, "answers": [{"questionIndex": 0, "selectedOption": "A"}]}
    if current_user.role != "student":
        raise HTTPException(status_code=400, detail="Only students can submit checkpoint answers")
        
    video = await Video.get(id)
    if not video or not video.isActive:
        raise HTTPException(status_code=404, detail="Video not found")
        
    cp_idx = body.get("checkpointIndex")
    user_answers = body.get("answers", [])
    
    if cp_idx is None or cp_idx >= len(video.checkpoints):
        raise HTTPException(status_code=400, detail="Invalid checkpoint index")
        
    checkpoint = video.checkpoints[cp_idx]
    questions = checkpoint.get("questions", [])
    
    correct_count = 0
    total_questions = len(questions)
    
    for ans in user_answers:
        q_idx = ans.get("questionIndex")
        sel_opt = ans.get("selectedOption")
        if q_idx is None or sel_opt is None or q_idx >= len(questions):
            continue
            
        correct_opt = questions[q_idx].get("correctOption")
        if correct_opt == sel_opt:
            correct_count += 1
            
    score_pct = (correct_count / total_questions * 100) if total_questions > 0 else 100.0
    passed = score_pct >= 50.0  # 50% passing threshold
    
    return {
        "success": True,
        "data": {
            "correctCount": correct_count,
            "totalQuestions": total_questions,
            "scorePercentage": score_pct,
            "passed": passed
        }
    }
