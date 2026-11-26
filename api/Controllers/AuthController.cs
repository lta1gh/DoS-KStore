using System.Security.Claims;
using KStore.Api.Data;
using KStore.Api.DTOs;
using KStore.Api.Models;
using KStore.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KStore.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly TokenService _token;
    public AuthController(AppDbContext db, TokenService token) { _db = db; _token = token; }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Username) || dto.Password?.Length < 3)
            return BadRequest(new { error = "Логин или пароль слишком короткие" });
        if (await _db.Users.AnyAsync(u => u.Username == dto.Username))
            return BadRequest(new { error = "Пользователь уже существует" });

        var user = new User
        {
            Username = dto.Username,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            IsAdmin = false
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return Ok(new AuthResponse(_token.CreateToken(user), user.Username, user.IsAdmin));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Username == dto.Username);
        if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            return Unauthorized(new { error = "Неверный логин или пароль" });
        return Ok(new AuthResponse(_token.CreateToken(user), user.Username, user.IsAdmin));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var id = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var user = await _db.Users.FindAsync(id);
        if (user == null) return Unauthorized();
        return Ok(new { user.Id, user.Username, user.IsAdmin });
    }
}